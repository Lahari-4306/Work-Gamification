"""Admin analytics and export endpoints."""

from typing import List, Optional
from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
import csv
import io
import json

from app.api.deps import require_admin
from app.database.session import get_db
from app.models.models import User, GameAssignment, Scenario, AuditLog
from app.models.session_models import Session, RawGameEvent, CalculatedFeature, Result, SessionStatus, ResultStatus
from app.schemas.game_schemas import (
    AnalyticsSummaryRequest,
    AnalyticsSummaryResponse,
    ExportRequest,
)


router = APIRouter(prefix="/api/v1/admin", tags=["admin-analytics"])


# ============================================================================
# Analytics Summary
# ============================================================================

@router.get("/analytics/summary", response_model=AnalyticsSummaryResponse)
async def get_analytics_summary(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    game_id: Optional[str] = None,
    scenario_id: Optional[UUID] = None,
    participant_id: Optional[UUID] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
):
    """Get analytics summary with optional filters."""

    # Build base query for sessions
    query = select(Session)

    # Join with scenario for game_id filter
    if game_id or scenario_id:
        query = query.join(Scenario, Session.scenario_id == Scenario.id)
        if game_id:
            query = query.where(Scenario.game_id == game_id)
        if scenario_id:
            query = query.where(Session.scenario_id == scenario_id)

    if participant_id:
        query = query.where(Session.participant_id == participant_id)
    if date_from:
        query = query.where(Session.started_at >= date_from)
    if date_to:
        query = query.where(Session.started_at <= date_to)

    # Total sessions
    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total_sessions = total_result.scalar() or 0

    # By status
    status_query = query.with_only_columns(Session.status, func.count()).group_by(Session.status)
    status_result = await db.execute(status_query)
    status_counts = {row[0].value: row[1] for row in status_result.all()}

    completed_sessions = status_counts.get("completed", 0)
    abandoned_sessions = status_counts.get("abandoned", 0)
    incomplete_sessions = status_counts.get("incomplete", 0)
    in_progress_sessions = status_counts.get("in_progress", 0)
    not_started_sessions = status_counts.get("not_started", 0)
    paused_sessions = status_counts.get("paused", 0)

    # Total participants (with sessions in filtered range)
    participant_query = select(func.count(func.distinct(Session.participant_id))).select_from(query.subquery())
    participant_result = await db.execute(participant_query)
    total_participants = participant_result.scalar() or 0

    # Average session duration (completed only)
    duration_query = select(
        func.avg(
            func.extract('epoch', Session.completed_at - Session.started_at) * 1000
        )
    ).where(
        Session.status == SessionStatus.completed,
        Session.completed_at.is_not(None),
        Session.started_at.is_not(None),
    )

    # Apply same filters
    if game_id or scenario_id:
        duration_query = duration_query.join(Scenario, Session.scenario_id == Scenario.id)
        if game_id:
            duration_query = duration_query.where(Scenario.game_id == game_id)
        if scenario_id:
            duration_query = duration_query.where(Session.scenario_id == scenario_id)
    if participant_id:
        duration_query = duration_query.where(Session.participant_id == participant_id)
    if date_from:
        duration_query = duration_query.where(Session.started_at >= date_from)
    if date_to:
        duration_query = duration_query.where(Session.started_at <= date_to)

    duration_result = await db.execute(duration_query)
    avg_session_duration_ms = duration_result.scalar()

    # By game
    by_game = {}
    if not game_id:
        game_query = select(
            Scenario.game_id,
            func.count(Session.id),
            func.count(Session.id).filter(Session.status == SessionStatus.completed),
            func.avg(
                func.extract('epoch', Session.completed_at - Session.started_at) * 1000
            ).filter(Session.status == SessionStatus.completed),
        ).join(Scenario, Session.scenario_id == Scenario.id).group_by(Scenario.game_id)

        if participant_id:
            game_query = game_query.where(Session.participant_id == participant_id)
        if date_from:
            game_query = game_query.where(Session.started_at >= date_from)
        if date_to:
            game_query = game_query.where(Session.started_at <= date_to)

        game_result = await db.execute(game_query)
        for row in game_result.all():
            by_game[row[0]] = {
                "total_sessions": row[1],
                "completed_sessions": row[2],
                "avg_duration_ms": float(row[3]) if row[3] else None,
            }

    # By scenario
    by_scenario = {}
    if not scenario_id:
        scenario_query = select(
            Scenario.id,
            Scenario.name,
            Scenario.game_id,
            Scenario.version,
            func.count(Session.id),
            func.count(Session.id).filter(Session.status == SessionStatus.completed),
            func.avg(
                func.extract('epoch', Session.completed_at - Session.started_at) * 1000
            ).filter(Session.status == SessionStatus.completed),
        ).join(Scenario, Session.scenario_id == Scenario.id).group_by(
            Scenario.id, Scenario.name, Scenario.game_id, Scenario.version
        )

        if game_id:
            scenario_query = scenario_query.where(Scenario.game_id == game_id)
        if participant_id:
            scenario_query = scenario_query.where(Session.participant_id == participant_id)
        if date_from:
            scenario_query = scenario_query.where(Session.started_at >= date_from)
        if date_to:
            scenario_query = scenario_query.where(Session.started_at <= date_to)

        scenario_result = await db.execute(scenario_query)
        for row in scenario_result.all():
            by_scenario[str(row[0])] = {
                "name": row[1],
                "game_id": row[2],
                "version": row[3],
                "total_sessions": row[4],
                "completed_sessions": row[5],
                "avg_duration_ms": float(row[6]) if row[6] else None,
            }

    return AnalyticsSummaryResponse(
        total_sessions=total_sessions,
        completed_sessions=completed_sessions,
        abandoned_sessions=abandoned_sessions,
        incomplete_sessions=incomplete_sessions,
        total_participants=total_participants,
        avg_session_duration_ms=float(avg_session_duration_ms) if avg_session_duration_ms else None,
        by_game=by_game,
        by_scenario=by_scenario,
    )


# ============================================================================
# CSV/JSON Export
# ============================================================================

@router.get("/exports/csv")
async def export_csv(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    game_id: Optional[str] = None,
    scenario_id: Optional[UUID] = None,
    participant_id: Optional[UUID] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_raw_events: bool = False,
):
    """Export sessions and results as CSV."""

    # Build query
    query = (
        select(
            Session.id,
            Session.assignment_id,
            Session.participant_id,
            Session.scenario_id,
            Session.started_at,
            Session.completed_at,
            Session.status,
            Session.client_version,
            Session.device_fingerprint_hash,
            Session.consent_version,
            Result.id.label("result_id"),
            Result.game_id,
            Result.scenario_version,
            Result.summary_json,
            Result.status.label("result_status"),
            Result.finalized_at,
            Result.finalized_by,
            User.email.label("participant_email"),
            User.full_name.label("participant_name"),
            Scenario.name.label("scenario_name"),
            Scenario.game_id.label("scenario_game_id"),
            Scenario.version.label("scenario_version"),
        )
        .join(User, Session.participant_id == User.id)
        .join(Scenario, Session.scenario_id == Scenario.id)
        .outerjoin(Result, Session.id == Result.session_id)
    )

    if game_id:
        query = query.where(Scenario.game_id == game_id)
    if scenario_id:
        query = query.where(Session.scenario_id == scenario_id)
    if participant_id:
        query = query.where(Session.participant_id == participant_id)
    if date_from:
        query = query.where(Session.started_at >= date_from)
    if date_to:
        query = query.where(Session.started_at <= date_to)

    query = query.order_by(Session.started_at.desc())

    result = await db.execute(query)
    rows = result.all()

    # Build CSV
    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    headers = [
        "session_id", "assignment_id", "participant_id", "participant_email", "participant_name",
        "scenario_id", "scenario_name", "scenario_game_id", "scenario_version",
        "session_started_at", "session_completed_at", "session_status",
        "client_version", "device_fingerprint_hash", "consent_version",
        "result_id", "result_game_id", "result_scenario_version",
        "result_status", "result_finalized_at", "result_finalized_by",
    ]

    # Add feature columns if any results have features
    feature_keys = set()
    for row in rows:
        if row.summary_json:
            feature_keys.update(row.summary_json.keys())

    # Only include main feature keys, not metadata
    main_features = [k for k in sorted(feature_keys) if not k.endswith("_sample_count") and k not in ("session_status", "feature_set_version", "is_incomplete")]
    headers.extend(main_features)

    writer.writerow(headers)

    # Data rows
    for row in rows:
        feature_values = []
        if row.summary_json:
            for k in main_features:
                v = row.summary_json.get(k)
                feature_values.append(json.dumps(v) if isinstance(v, (dict, list)) else v)
        else:
            feature_values = [""] * len(main_features)

        writer.writerow([
            str(row.id) if row.id else "",
            str(row.assignment_id) if row.assignment_id else "",
            str(row.participant_id) if row.participant_id else "",
            row.participant_email or "",
            row.participant_name or "",
            str(row.scenario_id) if row.scenario_id else "",
            row.scenario_name or "",
            row.scenario_game_id or "",
            row.scenario_version or "",
            row.started_at.isoformat() if row.started_at else "",
            row.completed_at.isoformat() if row.completed_at else "",
            row.status.value if row.status else "",
            row.client_version or "",
            row.device_fingerprint_hash or "",
            row.consent_version or "",
            str(row.result_id) if row.result_id else "",
            row.game_id or "",
            row.scenario_version or "",
            row.result_status.value if row.result_status else "",
            row.finalized_at.isoformat() if row.finalized_at else "",
            str(row.finalized_by) if row.finalized_by else "",
            *feature_values,
        ])

    csv_content = output.getvalue()
    output.close()

    # Generate filename
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"gamification_export_{timestamp}.csv"

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/exports/json")
async def export_json(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    game_id: Optional[str] = None,
    scenario_id: Optional[UUID] = None,
    participant_id: Optional[UUID] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_raw_events: bool = False,
):
    """Export sessions and results as JSON."""

    query = (
        select(
            Session.id,
            Session.assignment_id,
            Session.participant_id,
            Session.scenario_id,
            Session.started_at,
            Session.completed_at,
            Session.status,
            Session.client_version,
            Session.device_fingerprint_hash,
            Session.consent_version,
            Result.id.label("result_id"),
            Result.game_id,
            Result.scenario_version,
            Result.summary_json,
            Result.status.label("result_status"),
            Result.finalized_at,
            Result.finalized_by,
            User.email.label("participant_email"),
            User.full_name.label("participant_name"),
            Scenario.name.label("scenario_name"),
            Scenario.game_id.label("scenario_game_id"),
            Scenario.version.label("scenario_version"),
        )
        .join(User, Session.participant_id == User.id)
        .join(Scenario, Session.scenario_id == Scenario.id)
        .outerjoin(Result, Session.id == Result.session_id)
    )

    if game_id:
        query = query.where(Scenario.game_id == game_id)
    if scenario_id:
        query = query.where(Session.scenario_id == scenario_id)
    if participant_id:
        query = query.where(Session.participant_id == participant_id)
    if date_from:
        query = query.where(Session.started_at >= date_from)
    if date_to:
        query = query.where(Session.started_at <= date_to)

    query = query.order_by(Session.started_at.desc())

    result = await db.execute(query)
    rows = result.all()

    # Build JSON
    export_data = []
    for row in rows:
        export_data.append({
            "session_id": str(row.id) if row.id else None,
            "assignment_id": str(row.assignment_id) if row.assignment_id else None,
            "participant_id": str(row.participant_id) if row.participant_id else None,
            "participant_email": row.participant_email,
            "participant_name": row.participant_name,
            "scenario_id": str(row.scenario_id) if row.scenario_id else None,
            "scenario_name": row.scenario_name,
            "scenario_game_id": row.scenario_game_id,
            "scenario_version": row.scenario_version,
            "session_started_at": row.started_at.isoformat() if row.started_at else None,
            "session_completed_at": row.completed_at.isoformat() if row.completed_at else None,
            "session_status": row.status.value if row.status else None,
            "client_version": row.client_version,
            "device_fingerprint_hash": row.device_fingerprint_hash,
            "consent_version": row.consent_version,
            "result": {
                "id": str(row.result_id) if row.result_id else None,
                "game_id": row.game_id,
                "scenario_version": row.scenario_version,
                "summary_json": row.summary_json,
                "status": row.result_status.value if row.result_status else None,
                "finalized_at": row.finalized_at.isoformat() if row.finalized_at else None,
                "finalized_by": str(row.finalized_by) if row.finalized_by else None,
            } if row.result_id else None,
        })

    json_content = json.dumps(export_data, indent=2)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"gamification_export_{timestamp}.json"

    return Response(
        content=json_content,
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/analytics/game/{game_id}")
async def get_game_analytics(
    game_id: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    scenario_id: Optional[UUID] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
):
    """Get detailed analytics for a specific game."""

    if game_id not in ("grocery", "watch"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid game_id")

    # Session stats for this game
    query = (
        select(Session)
        .join(Scenario, Session.scenario_id == Scenario.id)
        .where(Scenario.game_id == game_id)
    )

    if scenario_id:
        query = query.where(Session.scenario_id == scenario_id)
    if date_from:
        query = query.where(Session.started_at >= date_from)
    if date_to:
        query = query.where(Session.started_at <= date_to)

    # Get all sessions
    result = await db.execute(query)
    sessions = result.scalars().all()

    # Aggregate features
    from app.models.session_models import CalculatedFeature

    session_ids = [s.id for s in sessions]
    if not session_ids:
        return {"game_id": game_id, "total_sessions": 0, "features": {}}

    feature_query = select(CalculatedFeature).where(CalculatedFeature.session_id.in_(session_ids))
    feature_result = await db.execute(feature_query)
    features = feature_result.scalars().all()

    # Aggregate by feature
    feature_aggregates = {}
    for f in features:
        for key, value in f.features_json.items():
            if key.endswith("_sample_count") or key in ("session_status", "feature_set_version", "is_incomplete"):
                continue
            if isinstance(value, (int, float)) and value is not None:
                if key not in feature_aggregates:
                    feature_aggregates[key] = {"sum": 0, "count": 0, "min": float("inf"), "max": float("-inf")}
                feature_aggregates[key]["sum"] += value
                feature_aggregates[key]["count"] += 1
                feature_aggregates[key]["min"] = min(feature_aggregates[key]["min"], value)
                feature_aggregates[key]["max"] = max(feature_aggregates[key]["max"], value)

    # Calculate averages
    feature_stats = {}
    for key, agg in feature_aggregates.items():
        if agg["count"] > 0:
            feature_stats[key] = {
                "mean": agg["sum"] / agg["count"],
                "count": agg["count"],
                "min": agg["min"],
                "max": agg["max"],
            }

    return {
        "game_id": game_id,
        "total_sessions": len(sessions),
        "completed_sessions": sum(1 for s in sessions if s.status == SessionStatus.completed),
        "abandoned_sessions": sum(1 for s in sessions if s.status == SessionStatus.abandoned),
        "incomplete_sessions": sum(1 for s in sessions if s.status == SessionStatus.incomplete),
        "features": feature_stats,
    }