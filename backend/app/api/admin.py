from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_admin
from app.database.session import get_db
from app.models.models import User, AuditLog
from app.schemas.schemas import (
    AdminPasswordResetResponse,
    AdminUserUpdate,
    UserOut,
)
from app.services.auth_service import generate_temporary_password, hash_password, revoke_all_user_tokens

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.get("/users", response_model=List[UserOut])
async def admin_list_users(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    page: int = 1,
    page_size: int = 20,
):
    offset = (page - 1) * page_size
    result = await db.execute(
        select(User)
        .where(User.role == "participant")
        .offset(offset)
        .limit(page_size)
    )
    users = result.scalars().all()
    return [UserOut.model_validate(u) for u in users]


@router.get("/users/{user_id}", response_model=UserOut)
async def admin_get_user(
    user_id: UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return UserOut.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserOut)
async def admin_update_user(
    user_id: UUID,
    data: AdminUserUpdate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if data.is_active is not None:
        user.is_active = data.is_active
        # If deactivating, revoke all sessions
        if data.is_active is False:
            await revoke_all_user_tokens(db, user.id, "admin_deactivated")

    audit = AuditLog(
        actor_id=admin.id,
        action="user_update",
        target_type="user",
        target_id=user.id,
        metadata_json={"is_active": data.is_active},
    )
    db.add(audit)
    await db.commit()
    await db.refresh(user)
    return UserOut.model_validate(user)


@router.post("/users/{user_id}/reset-password", response_model=AdminPasswordResetResponse)
async def admin_reset_password(
    user_id: UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    temp_password = generate_temporary_password()
    user.password_hash = hash_password(temp_password)
    user.must_change_password = True

    # Revoke all existing sessions for this user
    await revoke_all_user_tokens(db, user.id, "admin_reset")

    audit = AuditLog(
        actor_id=admin.id,
        action="password_reset",
        target_type="user",
        target_id=user.id,
        metadata_json={"target_email": user.email},
    )
    db.add(audit)
    await db.commit()
    await db.refresh(user)

    return AdminPasswordResetResponse(
        temporary_password=temp_password,
        message="Temporary password generated. Provide this to the participant out-of-band. They must change it on next login.",
    )
