from typing import List
from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_admin, require_participant
from app.database.session import get_db
from app.models.models import User, GameAssignment, Scenario, AuditLog, AssignmentStatus
from app.schemas.schemas import (
    AssignmentCreate,
    AssignmentOut,
    AssignmentUpdate,
)

router = APIRouter(prefix="/api/v1/admin/assignments", tags=["assignments"])


@router.post("", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    data: AssignmentCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    # Verify participant exists
    result = await db.execute(select(User).where(User.id == data.participant_id))
    participant = result.scalar_one_or_none()
    if participant is None or participant.role != "participant":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Participant not found")

    # Verify scenario exists
    result = await db.execute(select(Scenario).where(Scenario.id == data.scenario_id))
    scenario = result.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")

    assignment = GameAssignment(
        participant_id=data.participant_id,
        scenario_id=data.scenario_id,
        assigned_by=admin.id,
        due_at=data.due_at,
    )
    db.add(assignment)
    await db.commit()
    await db.refresh(assignment)
    return AssignmentOut.model_validate(assignment)


@router.get("", response_model=List[AssignmentOut])
async def list_assignments(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GameAssignment))
    assignments = result.scalars().all()
    return [AssignmentOut.model_validate(a) for a in assignments]


@router.get("/{assignment_id}", response_model=AssignmentOut)
async def get_assignment(
    assignment_id: UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GameAssignment).where(GameAssignment.id == assignment_id))
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    return AssignmentOut.model_validate(assignment)


@router.patch("/{assignment_id}", response_model=AssignmentOut)
async def update_assignment(
    assignment_id: UUID,
    data: AssignmentUpdate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GameAssignment).where(GameAssignment.id == assignment_id))
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    if data.due_at is not None:
        assignment.due_at = data.due_at
    if data.status is not None:
        assignment.status = AssignmentStatus(data.status)

    audit = AuditLog(
        actor_id=admin.id,
        action="assignment_update",
        target_type="assignment",
        target_id=assignment.id,
        metadata_json={"due_at": str(data.due_at) if data.due_at else None, "status": data.status},
    )
    db.add(audit)
    await db.commit()
    await db.refresh(assignment)
    return AssignmentOut.model_validate(assignment)


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_assignment(
    assignment_id: UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GameAssignment).where(GameAssignment.id == assignment_id))
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    audit = AuditLog(
        actor_id=admin.id,
        action="assignment_delete",
        target_type="assignment",
        target_id=assignment.id,
    )
    db.add(audit)
    await db.delete(assignment)
    await db.commit()
    return None


# Participant routes for viewing own assignments

participant_router = APIRouter(prefix="/api/v1/me/assignments", tags=["participant-assignments"])


@participant_router.get("", response_model=List[AssignmentOut])
async def participant_list_assignments(
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(GameAssignment).where(GameAssignment.participant_id == current_user.id)
    )
    assignments = result.scalars().all()
    return [AssignmentOut.model_validate(a) for a in assignments]


@participant_router.get("/{assignment_id}", response_model=AssignmentOut)
async def participant_get_assignment(
    assignment_id: UUID,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(GameAssignment).where(
            GameAssignment.id == assignment_id,
            GameAssignment.participant_id == current_user.id,
        )
    )
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    return AssignmentOut.model_validate(assignment)


@participant_router.patch("/{assignment_id}", response_model=AssignmentOut)
async def participant_update_assignment(
    assignment_id: UUID,
    data: AssignmentUpdate,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(GameAssignment).where(
            GameAssignment.id == assignment_id,
            GameAssignment.participant_id == current_user.id,
        )
    )
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    if data.due_at is not None:
        assignment.due_at = data.due_at
    if data.status is not None:
        assignment.status = AssignmentStatus(data.status)

    audit = AuditLog(
        actor_id=current_user.id,
        action="assignment_update",
        target_type="assignment",
        target_id=assignment.id,
        metadata_json={"actor_role": "participant"},
    )
    db.add(audit)
    await db.commit()
    await db.refresh(assignment)
    return AssignmentOut.model_validate(assignment)