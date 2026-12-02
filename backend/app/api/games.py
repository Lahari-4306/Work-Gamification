"""Game session endpoints: start, events, complete, abandon."""

from typing import List, Optional
from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_admin, require_participant
from app.database.session import get_db
from app.models.models import User, GameAssignment, Scenario, AuditLog, AssignmentStatus
from app.models.session_models import Session, RawGameEvent, SessionStatus, Result, ResultStatus
from app.schemas.game_schemas import (
    SessionStartRequest,
    SessionStartResponse,
    SessionCompleteRequest,
    SessionCompleteResponse,
    SessionAbandonRequest,
    SessionOut,
    GameEventBatchCreate,
    GameEventBatchResponse,
    CalculatedFeatureOut,
    ResultOut,
)
from app.services.grocery_game import (
    create_initial_session_state as grocery_create_initial_state,
    validate_scenario_definition as validate_grocery_definition,
    validate_scenario_scoring_rules as validate_grocery_scoring,
)
from app.services.watch_game import (
    create_initial_session_state as watch_create_initial_state,
    generate_contact_spawn_schedule,
    validate_scenario_definition as validate_watch_definition,
    validate_scenario_scoring_rules as validate_watch_scoring,
)
from app.services.event_validator import validate_event_batch, validate_elapsed_monotonic, validate_game_id_consistency
from app.services.feature_calculator import calculate_features_for_session


router = APIRouter(prefix="/api/v1/sessions", tags=["game-sessions"])


# ============================================================================
# Session Lifecycle
# ============================================================================

@router.post("/start", response_model=SessionStartResponse, status_code=status.HTTP_201_CREATED)
async def start_session(
    data: SessionStartRequest,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    """Start a new game session for an assignment."""
    # Verify assignment exists and belongs to this participant
    result = await db.execute(
        select(GameAssignment).where(
            GameAssignment.id == data.assignment_id,
            GameAssignment.participant_id == current_user.id,
        )
    )
    assignment = result.scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    # Check assignment status
    if assignment.status not in (AssignmentStatus.assigned, AssignmentStatus.in_progress):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assignment not available for start")

    # Verify scenario exists
    result = await db.execute(select(Scenario).where(Scenario.id == assignment.scenario_id))
    scenario = result.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")

    # Check for existing session for this assignment
    result = await db.execute(select(Session).where(Session.assignment_id == data.assignment_id))
    existing_session = result.scalar_one_or_none()
    if existing_session is not None:
        if existing_session.status in (SessionStatus.not_started, SessionStatus.in_progress, SessionStatus.paused):
            # Return existing session
            return SessionStartResponse(
                session_id=existing_session.id,
                status=existing_session.status.value,
                started_at=existing_session.started_at or datetime.now(timezone.utc),
            )
        elif existing_session.status in (SessionStatus.completed, SessionStatus.abandoned, SessionStatus.incomplete):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session already finished")

    # Create new session
    session = Session(
        assignment_id=data.assignment_id,
        participant_id=current_user.id,
        scenario_id=assignment.scenario_id,
        started_at=datetime.now(timezone.utc),
        status=SessionStatus.in_progress,
        client_version=data.client_version,
        device_fingerprint_hash=data.device_fingerprint_hash,
        consent_version=data.consent_version,
    )
    db.add(session)

    # Update assignment status
    assignment.status = AssignmentStatus.in_progress

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        action="session_start",
        target_type="session",
        target_id=session.id,
        metadata_json={"assignment_id": str(data.assignment_id), "scenario_id": str(assignment.scenario_id)},
    )
    db.add(audit)

    await db.commit()
    await db.refresh(session)

    return SessionStartResponse(
        session_id=session.id,
        status=session.status.value,
        started_at=session.started_at,
    )


@router.get("", response_model=List[SessionOut])
async def list_sessions(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    assignment_id: Optional[UUID] = None,
    participant_id: Optional[UUID] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
):
    """Admin: list all sessions with filters."""
    query = select(Session)

    if assignment_id:
        query = query.where(Session.assignment_id == assignment_id)
    if participant_id:
        query = query.where(Session.participant_id == participant_id)
    if status:
        query = query.where(Session.status == SessionStatus(status))

    query = query.offset((page - 1) * page_size).limit(page_size).order_by(Session.started_at.desc())

    result = await db.execute(query)
    sessions = result.scalars().all()
    return [SessionOut.model_validate(s) for s in sessions]


@router.get("/{session_id}", response_model=SessionOut)
async def get_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get session details (admin or owning participant)."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    # Authorization: admin or owning participant
    if current_user.role != "administrator" and session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this session")

    return SessionOut.model_validate(session)


@router.get("/{session_id}/events", response_model=List[dict])
async def get_session_events(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 1000,
):
    """Get raw events for a session (ordered by elapsed_ms)."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if current_user.role != "administrator" and session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    result = await db.execute(
        select(RawGameEvent)
        .where(RawGameEvent.session_id == session_id)
        .order_by(RawGameEvent.elapsed_ms)
        .limit(limit)
    )
    events = result.scalars().all()

    return [
        {
            "id": str(e.id),
            "event_id": e.event_id,
            "event_type": e.event_type,
            "event_schema_version": e.event_schema_version,
            "utc_timestamp": e.utc_timestamp.isoformat(),
            "elapsed_ms": e.elapsed_ms,
            "state_json": e.state_json,
            "info_available_json": e.info_available_json,
            "payload_json": e.payload_json,
            "received_at": e.received_at.isoformat(),
        }
        for e in events
    ]


# ============================================================================
# Event Ingestion
# ============================================================================

@router.post("/{session_id}/events", response_model=GameEventBatchResponse)
async def ingest_events(
    session_id: UUID,
    data: GameEventBatchCreate,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    """Ingest a batch of game events for a session."""
    # Verify session exists and belongs to this participant
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this session")

    if session.status in (SessionStatus.completed, SessionStatus.abandoned, SessionStatus.incomplete):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session already finished")

    # Validate elapsed_ms monotonic
    monotonic_errors = validate_elapsed_monotonic(data.events)
    if monotonic_errors:
        return GameEventBatchResponse(
            accepted=0,
            duplicates_rejected=0,
            errors=monotonic_errors,
        )

    # Validate game_id consistency
    game_id = scenario.game_id if (scenario := await db.get(Scenario, session.scenario_id)) else "grocery"
    consistency_errors = validate_game_id_consistency(data.events, game_id)
    if consistency_errors:
        return GameEventBatchResponse(
            accepted=0,
            duplicates_rejected=0,
            errors=consistency_errors,
        )

    # Validate event payloads
    valid_events, validation_errors = validate_event_batch(data.events, game_id)

    if validation_errors and not valid_events:
        return GameEventBatchResponse(
            accepted=0,
            duplicates_rejected=0,
            errors=validation_errors,
        )

    # Deduplicate on event_id (ULID) - check existing
    event_ids = [e.event_id for e in valid_events]
    result = await db.execute(
        select(RawGameEvent.event_id).where(RawGameEvent.event_id.in_(event_ids))
    )
    existing_event_ids = set(result.scalars().all())

    # Filter out duplicates
    new_events = [e for e in valid_events if e.event_id not in existing_event_ids]
    duplicates_rejected = len(valid_events) - len(new_events)

    # Insert new events
    for event in new_events:
        raw_event = RawGameEvent(
            event_id=event.event_id,
            session_id=session_id,
            game_id=game_id,
            scenario_id=session.scenario_id,
            scenario_version=scenario.version if scenario else "1.0.0",
            event_type=event.event_type,
            event_schema_version=event.event_schema_version,
            utc_timestamp=event.utc_timestamp,
            elapsed_ms=event.elapsed_ms,
            state_json=event.state_json,
            info_available_json=event.info_available_json,
            payload_json=event.payload_json,
        )
        db.add(raw_event)

    await db.commit()

    return GameEventBatchResponse(
        accepted=len(new_events),
        duplicates_rejected=duplicates_rejected,
        errors=validation_errors,
    )


# ============================================================================
# Session Complete / Abandon
# ============================================================================

@router.post("/{session_id}/complete", response_model=SessionCompleteResponse)
async def complete_session(
    session_id: UUID,
    data: SessionCompleteRequest,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    """Mark session as completed (natural end)."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if session.status in (SessionStatus.completed, SessionStatus.abandoned, SessionStatus.incomplete):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session already finished")

    session.status = SessionStatus(data.status)
    session.completed_at = datetime.now(timezone.utc)

    # Update assignment
    result = await db.execute(select(GameAssignment).where(GameAssignment.id == session.assignment_id))
    assignment = result.scalar_one_or_none()
    if assignment:
        assignment.status = AssignmentStatus.completed

    # Calculate features and create result
    try:
        features = await calculate_features_for_session(db, session_id, session.game_id if hasattr(session, 'game_id') else "grocery")

        # Create result record
        result_obj = Result(
            session_id=session_id,
            game_id="grocery",  # TODO: get from scenario
            scenario_version=scenario.version if scenario else "1.0.0",
            summary_json=features,
            status=ResultStatus.finalized,
            finalized_at=datetime.now(timezone.utc),
            finalized_by=current_user.id,
        )
        db.add(result_obj)
    except Exception as e:
        # Log error but don't fail completion
        import logging
        logging.getLogger(__name__).error(f"Feature calculation failed: {e}")

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        action="session_complete",
        target_type="session",
        target_id=session.id,
        metadata_json={"status": data.status},
    )
    db.add(audit)

    await db.commit()
    await db.refresh(session)

    return SessionCompleteResponse(
        session_id=session.id,
        status=session.status.value,
        completed_at=session.completed_at,
    )


@router.post("/{session_id}/abandon", response_model=SessionCompleteResponse)
async def abandon_session(
    session_id: UUID,
    data: SessionAbandonRequest,
    current_user: User = Depends(require_participant),
    db: AsyncSession = Depends(get_db),
):
    """Abandon session (explicit participant action)."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if session.status in (SessionStatus.completed, SessionStatus.abandoned, SessionStatus.incomplete):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session already finished")

    session.status = SessionStatus.abandoned
    session.completed_at = datetime.now(timezone.utc)

    # Update assignment
    result = await db.execute(select(GameAssignment).where(GameAssignment.id == session.assignment_id))
    assignment = result.scalar_one_or_none()
    if assignment:
        assignment.status = AssignmentStatus.expired

    # Calculate partial features
    try:
        features = await calculate_features_for_session(db, session_id, "grocery")
        result_obj = Result(
            session_id=session_id,
            game_id="grocery",
            scenario_version=scenario.version if scenario else "1.0.0",
            summary_json=features,
            status=ResultStatus.draft,
        )
        db.add(result_obj)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Feature calculation failed: {e}")

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        action="session_abandon",
        target_type="session",
        target_id=session.id,
        metadata_json={"reason": data.reason},
    )
    db.add(audit)

    await db.commit()
    await db.refresh(session)

    return SessionCompleteResponse(
        session_id=session.id,
        status=session.status.value,
        completed_at=session.completed_at,
    )


# ============================================================================
# Results & Features
# ============================================================================

@router.get("/{session_id}/features", response_model=CalculatedFeatureOut)
async def get_session_features(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get calculated features for a session."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if current_user.role != "administrator" and session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    result = await db.execute(
        select(RawGameEvent).where(RawGameEvent.session_id == session_id)
    )
    # Check if features already calculated
    from app.models.session_models import CalculatedFeature
    result = await db.execute(
        select(CalculatedFeature).where(CalculatedFeature.session_id == session_id)
    )
    features = result.scalar_one_or_none()

    if features:
        return CalculatedFeatureOut.model_validate(features)

    # Calculate on demand
    features_dict = await calculate_features_for_session(db, session_id, "grocery")
    # Fetch the created record
    result = await db.execute(
        select(CalculatedFeature).where(CalculatedFeature.session_id == session_id)
    )
    features = result.scalar_one_or_none()
    return CalculatedFeatureOut.model_validate(features)


@router.get("/{session_id}/result", response_model=ResultOut)
async def get_session_result(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get final result for a session."""
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if current_user.role != "administrator" and session.participant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    result = await db.execute(select(Result).where(Result.session_id == session_id))
    result_obj = result.scalar_one_or_none()
    if result_obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not found")

    return ResultOut.model_validate(result_obj)