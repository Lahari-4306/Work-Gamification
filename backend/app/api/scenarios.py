from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_admin, require_participant
from app.database.session import get_db
from app.models.models import User, Scenario, AuditLog
from app.schemas.schemas import ScenarioCreate, ScenarioOut, ScenarioUpdate

router = APIRouter(prefix="/api/v1/admin/scenarios", tags=["scenarios"])


@router.post("", response_model=ScenarioOut, status_code=status.HTTP_201_CREATED)
async def create_scenario(
    data: ScenarioCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    scenario = Scenario(
        game_id=data.game_id,
        version=data.version,
        name=data.name,
        definition_json=data.definition_json,
        scoring_rules_json=data.scoring_rules_json,
        created_by=admin.id,
    )
    db.add(scenario)
    await db.commit()
    await db.refresh(scenario)
    return ScenarioOut.model_validate(scenario)


@router.get("", response_model=List[ScenarioOut])
async def list_scenarios(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scenario))
    scenarios = result.scalars().all()
    return [ScenarioOut.model_validate(s) for s in scenarios]


@router.get("/{scenario_id}", response_model=ScenarioOut)
async def get_scenario(
    scenario_id: UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scenario).where(Scenario.id == scenario_id))
    scenario = result.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return ScenarioOut.model_validate(scenario)


@router.patch("/{scenario_id}", response_model=ScenarioOut)
async def update_scenario(
    scenario_id: UUID,
    data: ScenarioUpdate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scenario).where(Scenario.id == scenario_id))
    scenario = result.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")

    if data.name is not None:
        scenario.name = data.name
    if data.definition_json is not None:
        scenario.definition_json = data.definition_json
    if data.scoring_rules_json is not None:
        scenario.scoring_rules_json = data.scoring_rules_json
    if data.is_active is not None:
        scenario.is_active = data.is_active

    audit = AuditLog(
        actor_id=admin.id,
        action="scenario_update",
        target_type="scenario",
        target_id=scenario.id,
    )
    db.add(audit)
    await db.commit()
    await db.refresh(scenario)
    return ScenarioOut.model_validate(scenario)


participant_router = APIRouter(prefix="/api/v1/scenarios", tags=["participant-scenarios"])


@participant_router.get("/{scenario_id}/definition")
async def participant_get_scenario_definition(
    scenario_id: UUID,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scenario).where(Scenario.id == scenario_id))
    scenario = result.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return {
        "id": scenario.id,
        "game_id": scenario.game_id,
        "version": scenario.version,
        "name": scenario.name,
        "definition_json": scenario.definition_json,
        "scoring_rules_json": scenario.scoring_rules_json,
    }
