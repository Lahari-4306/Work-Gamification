from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.rate_limiter import limiter
from app.database.session import get_db
from app.models.models import User, UserRole, Consent, AuditLog
from app.schemas.schemas import (
    ConsentAccept,
    ConsentOut,
    PasswordChange,
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
    UserUpdate,
)
from app.services.auth_service import (
    create_access_token,
    create_refresh_token,
    generate_temporary_password,
    hash_password,
    revoke_all_user_tokens,
    rotate_refresh_token,
    verify_password,
    verify_refresh_token,
)

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def log_audit(
    db: AsyncSession,
    actor: User,
    action: str,
    target_type: str,
    target_id=None,
    metadata: dict | None = None,
    ip: str | None = None,
) -> None:
    audit = AuditLog(
        actor_id=actor.id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        metadata_json=metadata,
        ip_address=ip,
    )
    db.add(audit)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def register(
    data: UserRegister,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    if data.password != data.password_confirm:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password and confirmation do not match",
        )

    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        full_name=data.full_name,
        role=UserRole.participant,
    )
    db.add(user)
    await db.flush()

    log_audit(db, user, "register", "user", user.id, {"email": user.email}, request.client.host if request.client else None)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user.id, user.role.value)
    refresh_token = await create_refresh_token(db, user.id, request.headers.get("user-agent"), request.client.host if request.client else None)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
async def login(
    data: UserLogin,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(data.password, user.password_hash):
        log_audit(db, user, "login_failed", "user", user.id if user else None, {"email": data.email}, request.client.host if request.client else None)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    user.last_login_at = datetime.now(timezone.utc)
    log_audit(db, user, "login", "user", user.id, {"email": user.email}, request.client.host if request.client else None)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user.id, user.role.value)
    refresh_token = await create_refresh_token(db, user.id, request.headers.get("user-agent"), request.client.host if request.client else None)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
    )


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("10/minute")
async def refresh(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
    security = HTTPBearer()
    try:
        credentials = await security(request)
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token",
        )

    refresh_token = credentials.credentials

    # Verify and rotate the refresh token
    result = await rotate_refresh_token(
        db,
        refresh_token,
        request.headers.get("user-agent"),
        request.client.host if request.client else None
    )

    if result is None:
        # Check if it was a reuse attack
        from app.services.auth_service import _hash_token
        token_hash = _hash_token(refresh_token)
        from app.models.models import RefreshToken
        existing_result = await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        existing = existing_result.scalar_one_or_none()

        if existing and existing.revoked and existing.revoked_reason == "reuse_detected":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token reuse detected. Session revoked for security.",
            )

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    new_access_token, new_refresh_token = result

    # Get user for response
    from app.models.models import User
    result = await db.execute(select(User).where(User.id == User.id))
    # Actually we need to get user from the token rotation
    # The rotation function already validated the user exists
    # Let's fetch it again
    # We can get user_id from the access token payload
    from app.services.auth_service import decode_access_token
    payload = decode_access_token(new_access_token)
    user_id = payload.get("sub") if payload else None

    if user_id:
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if user and user.is_active:
            return TokenResponse(
                access_token=new_access_token,
                refresh_token=new_refresh_token,
                user=UserOut.model_validate(user),
            )

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="User not found or inactive",
    )


@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Revoke all refresh tokens for this user
    await revoke_all_user_tokens(db, current_user.id, "logout")
    log_audit(db, current_user, "logout", "user", current_user.id)
    await db.commit()
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.patch("/me", response_model=UserOut)
async def update_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.full_name is not None:
        current_user.full_name = data.full_name
    await db.commit()
    await db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/me/password")
@limiter.limit("3/hour")
async def change_password(
    request: Request,
    data: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.new_password != data.new_password_confirm:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="New password and confirmation do not match",
        )

    if not verify_password(data.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect",
        )

    current_user.password_hash = hash_password(data.new_password)
    current_user.must_change_password = False

    # Revoke all existing sessions (refresh tokens)
    await revoke_all_user_tokens(db, current_user.id, "password_change")

    log_audit(db, current_user, "password_change", "user", current_user.id)
    await db.commit()
    await db.refresh(current_user)
    return {"message": "Password changed successfully"}


@router.get("/me/consent", response_model=ConsentOut)
async def get_consent(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Consent).where(Consent.user_id == current_user.id))
    consent = result.scalar_one_or_none()
    if consent is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Consent not found",
        )
    return ConsentOut.model_validate(consent)


@router.post("/me/consent", response_model=ConsentOut)
async def accept_consent(
    data: ConsentAccept,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Consent).where(Consent.user_id == current_user.id))
    consent = result.scalar_one_or_none()
    if consent is None:
        consent = Consent(user_id=current_user.id, version=data.version)
        db.add(consent)
    else:
        consent.version = data.version
        consent.accepted_at = datetime.now(timezone.utc)
    log_audit(db, current_user, "consent_accepted", "consent", consent.id, {"version": data.version})
    await db.commit()
    await db.refresh(consent)
    return ConsentOut.model_validate(consent)
