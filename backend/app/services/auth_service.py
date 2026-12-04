import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.models import RefreshToken

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")


def _get_jwt_keys():
    """Get JWT signing keys - RS256 is required in production."""
    if settings.JWT_PRIVATE_KEY and settings.JWT_PUBLIC_KEY:
        return settings.JWT_PRIVATE_KEY, settings.JWT_PUBLIC_KEY, "RS256"
    if settings.ENVIRONMENT == "production":
        raise RuntimeError("JWT_PRIVATE_KEY and JWT_PUBLIC_KEY are required in production")
    return settings.SECRET_KEY, settings.SECRET_KEY, "HS256"


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user_id: uuid.UUID, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    private_key, _, algorithm = _get_jwt_keys()
    return jwt.encode(payload, private_key, algorithm=algorithm)


def _hash_token(token: str) -> str:
    """Hash a token for storage using SHA-256."""
    return hashlib.sha256(token.encode()).hexdigest()


async def create_refresh_token(db: AsyncSession, user_id: uuid.UUID, parent_token_hash: str | None = None, user_agent: str | None = None, ip_address: str | None = None) -> str:
    """Create a new refresh token, store its hash, and return the plain token."""
    # Generate a secure random token
    token = secrets.token_urlsafe(48)
    token_hash = _hash_token(token)

    expire = datetime.now(timezone.utc) + timedelta(days=7)

    refresh_token = RefreshToken(
        user_id=user_id,
        token_hash=token_hash,
        parent_token_hash=parent_token_hash,
        expires_at=expire,
        user_agent=user_agent,
        ip_address=ip_address,
    )
    db.add(refresh_token)
    await db.flush()

    return token


async def verify_refresh_token(db: AsyncSession, token: str) -> Optional[RefreshToken]:
    """Verify a refresh token and return the RefreshToken record if valid."""
    token_hash = _hash_token(token)

    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked == False,
            RefreshToken.expires_at > datetime.now(timezone.utc)
        )
    )
    refresh_token = result.scalar_one_or_none()

    if refresh_token:
        refresh_token.last_used_at = datetime.now(timezone.utc)
        await db.flush()

    return refresh_token


async def rotate_refresh_token(
    db: AsyncSession,
    old_token: str,
    user_agent: str | None = None,
    ip_address: str | None = None
) -> tuple[str, str] | None:
    """
    Rotate a refresh token: revoke the old one, create a new one.
    Returns (new_access_token, new_refresh_token) or None if invalid/reused.
    """
    token_hash = _hash_token(old_token)

    # First check if this token exists and its state
    result = await db.execute(
        select(RefreshToken).where(RefreshToken.token_hash == token_hash)
    )
    existing = result.scalar_one_or_none()

    if existing is None:
        # Token not found - could be replay attack or already rotated
        return None

    if existing.revoked:
        # REUSE DETECTED - revoke entire token family
        await revoke_token_family(db, existing.user_id, existing.token_hash, "reuse_detected")
        return None

    if existing.expires_at <= datetime.now(timezone.utc):
        # Expired
        return None

    # Valid token - rotate it
    user_id = existing.user_id
    parent_hash = existing.token_hash

    # Revoke the old token
    existing.revoked = True
    existing.revoked_at = datetime.now(timezone.utc)
    existing.revoked_reason = "rotation"

    # Create new refresh token
    new_refresh_token = await create_refresh_token(db, user_id, parent_hash, user_agent, ip_address)

    # Create new access token
    # We need to get the user's role
    from app.models.models import User
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        return None

    new_access_token = create_access_token(user_id, user.role.value)

    return new_access_token, new_refresh_token


async def revoke_token_family(db: AsyncSession, user_id: uuid.UUID, token_hash: str, reason: str) -> None:
    """Revoke all tokens in a family (connected by parent_token_hash chain)."""
    # Find all tokens for this user that are part of this family
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked == False
        )
    )
    tokens = result.scalars().all()

    # Revoke all tokens in the family
    for token in tokens:
        token.revoked = True
        token.revoked_at = datetime.now(timezone.utc)
        token.revoked_reason = reason

    await db.flush()


async def revoke_all_user_tokens(db: AsyncSession, user_id: uuid.UUID, reason: str) -> None:
    """Revoke all refresh tokens for a user."""
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked == False
        )
    )
    tokens = result.scalars().all()

    for token in tokens:
        token.revoked = True
        token.revoked_at = datetime.now(timezone.utc)
        token.revoked_reason = reason

    await db.flush()


def decode_access_token(token: str) -> Optional[dict]:
    try:
        _, public_key, algorithm = _get_jwt_keys()
        payload = jwt.decode(token, public_key, algorithms=[algorithm])
        if payload.get("type") != "access":
            return None
        return payload
    except JWTError:
        return None


def generate_temporary_password() -> str:
    import string
    alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
    while True:
        password = "".join(secrets.choice(alphabet) for _ in range(12))
        if (
            any(c.islower() for c in password)
            and any(c.isupper() for c in password)
            and any(c.isdigit() for c in password)
            and any(c in "!@#$%^&*" for c in password)
        ):
            return password