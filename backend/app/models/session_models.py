import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import Boolean, DateTime, Enum as SQLEnum, ForeignKey, Text, func, Index, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.models import ScenarioGame


class SessionStatus(str, Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    paused = "paused"
    completed = "completed"
    abandoned = "abandoned"
    incomplete = "incomplete"


class ResultStatus(str, Enum):
    draft = "draft"
    finalized = "finalized"


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("game_assignments.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    participant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    scenario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("scenarios.id", ondelete="RESTRICT"), nullable=False
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[SessionStatus] = mapped_column(
        SQLEnum(SessionStatus, name="session_status"), nullable=False, server_default=SessionStatus.not_started
    )
    client_version: Mapped[str] = mapped_column(Text, nullable=True)
    device_fingerprint_hash: Mapped[str] = mapped_column(Text, nullable=True)
    consent_version: Mapped[str] = mapped_column(Text, nullable=False)

    assignment = relationship("GameAssignment", foreign_keys=[assignment_id])
    participant = relationship("User", foreign_keys=[participant_id])
    scenario = relationship("Scenario", foreign_keys=[scenario_id])

    raw_events = relationship("RawGameEvent", back_populates="session", cascade="all, delete-orphan")
    calculated_features = relationship("CalculatedFeature", back_populates="session", cascade="all, delete-orphan")
    result = relationship("Result", back_populates="session", uselist=False, cascade="all, delete-orphan")


class RawGameEvent(Base):
    __tablename__ = "raw_game_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True, index=True)
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    game_id: Mapped[ScenarioGame] = mapped_column(
        SQLEnum(ScenarioGame, name="scenario_game"), nullable=False
    )
    scenario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("scenarios.id", ondelete="RESTRICT"), nullable=False
    )
    scenario_version: Mapped[str] = mapped_column(Text, nullable=False)
    event_type: Mapped[str] = mapped_column(Text, nullable=False)
    event_schema_version: Mapped[str] = mapped_column(Text, nullable=False)
    utc_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    elapsed_ms: Mapped[int] = mapped_column(nullable=False)
    state_json: Mapped[dict] = mapped_column(JSONB(astext_type=Text()), nullable=False)
    info_available_json: Mapped[dict] = mapped_column(JSONB(astext_type=Text()), nullable=False)
    payload_json: Mapped[dict] = mapped_column(JSONB(astext_type=Text()), nullable=False)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    session = relationship("Session", back_populates="raw_events")
    scenario = relationship("Scenario", foreign_keys=[scenario_id])

    __table_args__ = (
        Index("ix_raw_game_events_session_id_utc_timestamp", "session_id", "utc_timestamp"),
        Index("ix_raw_game_events_session_id_elapsed_ms", "session_id", "elapsed_ms"),
    )


class CalculatedFeature(Base):
    __tablename__ = "calculated_features"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    feature_set_version: Mapped[str] = mapped_column(Text, nullable=False)
    features_json: Mapped[dict] = mapped_column(JSONB(astext_type=Text()), nullable=False)
    computed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    session = relationship("Session", back_populates="calculated_features")

    __table_args__ = (
        UniqueConstraint("session_id", "feature_set_version", name="uq_calculated_features_session_id_feature_set_version"),
    )


class Result(Base):
    __tablename__ = "results"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )
    game_id: Mapped[ScenarioGame] = mapped_column(
        SQLEnum(ScenarioGame, name="scenario_game"), nullable=False
    )
    scenario_version: Mapped[str] = mapped_column(Text, nullable=False)
    summary_json: Mapped[dict] = mapped_column(JSONB(astext_type=Text()), nullable=False)
    status: Mapped[ResultStatus] = mapped_column(
        SQLEnum(ResultStatus, name="result_status"), nullable=False, server_default=ResultStatus.draft
    )
    finalized_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    finalized_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    session = relationship("Session", back_populates="result")
    finalizer = relationship("User", foreign_keys=[finalized_by])

    __table_args__ = (
        UniqueConstraint("session_id", name="uq_results_session_id"),
    )