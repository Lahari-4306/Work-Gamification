from datetime import datetime
from typing import Any, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


# ============================================================================
# Common Event Envelope (all games)
# ============================================================================

class GameEventBase(BaseModel):
    """Base model for all game events - envelope fields."""
    event_id: str = Field(..., description="ULID client-generated unique identifier")
    event_type: str = Field(..., description="Game-specific event type")
    event_schema_version: str = Field(..., description="Semver of this event schema")
    utc_timestamp: datetime = Field(..., description="Client clock UTC")
    elapsed_ms: int = Field(..., ge=0, description="Milliseconds since session start (monotonic)")
    state_json: dict[str, Any] = Field(..., description="Full game state snapshot at event time")
    info_available_json: dict[str, Any] = Field(..., description="What participant could see/know at this moment")
    payload_json: dict[str, Any] = Field(..., description="Event-specific data")


class GameEventCreate(GameEventBase):
    """Incoming event batch item."""
    pass


class GameEventBatchCreate(BaseModel):
    """Batch of events for a session."""
    events: list[GameEventCreate] = Field(..., min_length=1, max_length=500)


class GameEventOut(BaseModel):
    """Stored event with server metadata."""
    id: UUID
    event_id: str
    session_id: UUID
    game_id: str
    scenario_id: UUID
    scenario_version: str
    event_type: str
    event_schema_version: str
    utc_timestamp: datetime
    elapsed_ms: int
    state_json: dict[str, Any]
    info_available_json: dict[str, Any]
    payload_json: dict[str, Any]
    received_at: datetime

    model_config = {"from_attributes": True}


class GameEventBatchResponse(BaseModel):
    accepted: int = 0
    duplicates_rejected: int = 0
    errors: list[dict[str, Any]] = []


# ============================================================================
# Grocery Planning Event Payloads
# ============================================================================

class GroceryProductInspectedPayload(BaseModel):
    product_id: str
    trip_number: int = Field(..., ge=1, le=5)


class GroceryProductsComparedPayload(BaseModel):
    product_ids: list[str] = Field(..., min_length=2)
    comparison_duration_ms: int = Field(..., ge=0)
    trip_number: int = Field(..., ge=1, le=5)


class GroceryProductPurchasedPayload(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)
    total_price: float = Field(..., ge=0)
    budget_before: float = Field(..., ge=0)
    budget_after: float = Field(..., ge=0)
    trip_number: int = Field(..., ge=1, le=5)
    was_compared: bool


class GroceryProductDismissedPayload(BaseModel):
    product_id: str
    trip_number: int = Field(..., ge=1, le=5)
    reason: Literal["price_too_high", "not_needed", "other"]


class GroceryTripAbandonedPayload(BaseModel):
    trip_number: int = Field(..., ge=1, le=5)
    budget_remaining: float = Field(..., ge=0)
    cart_items: list[str] = []
    time_in_trip_ms: int = Field(..., ge=0)


class GroceryTripCompletedPayload(BaseModel):
    trip_number: int = Field(..., ge=1, le=5)
    cart_items: list[dict[str, Any]] = []  # {product_id, quantity, price}
    total_spent: float = Field(..., ge=0)
    budget_remaining: float = Field(..., ge=0)
    requirements_met: list[str] = []
    requirements_unmet: list[str] = []


class GroceryPlanRevisedPayload(BaseModel):
    trip_number: int = Field(..., ge=1, le=5)
    added_items: list[str] = []
    removed_items: list[str] = []
    trigger: Literal["price_change", "new_requirement", "voluntary"]


class GroceryPriceChangeNotificationPayload(BaseModel):
    trip_number: int = Field(..., ge=1, le=5)
    changes: list[dict[str, Any]] = []  # {product_id, old_price, new_price}
    acknowledged_at_ms: int = Field(..., ge=0)


class GroceryRequirementChangeNotificationPayload(BaseModel):
    trip_number: int = Field(..., ge=1, le=5)
    new_requirements: list[dict[str, Any]] = []  # {id, description, priority}
    acknowledged_at_ms: int = Field(..., ge=0)


class GrocerySessionStartPayload(BaseModel):
    scenario_version: str


class GrocerySessionEndPayload(BaseModel):
    status: Literal["completed", "incomplete", "abandoned"]


# ============================================================================
# The Watch Event Payloads
# ============================================================================

class WatchContactSpawnedPayload(BaseModel):
    """Server-authoritative - client never sends this."""
    contact_id: str
    spawn_time_ms: int = Field(..., ge=0)
    position: dict[str, float]  # {bearing, range} or {x, y}
    velocity: dict[str, float]  # {speed, heading}
    true_classification: str
    zone: str
    detectable: bool
    standing_order_id: str


class WatchContactSelectedPayload(BaseModel):
    contact_id: str
    time_since_spawn_ms: int = Field(..., ge=0)


class WatchContactInspectedPayload(BaseModel):
    contact_id: str
    inspection_duration_ms: int = Field(..., ge=0)
    sensor_data_viewed: list[str] = []


class WatchResponseAllowPayload(BaseModel):
    contact_id: str
    time_since_spawn_ms: int = Field(..., ge=0)
    time_since_inspection_ms: int = Field(..., ge=0)


class WatchResponseChallengePayload(BaseModel):
    contact_id: str
    time_since_spawn_ms: int = Field(..., ge=0)
    time_since_inspection_ms: int = Field(..., ge=0)


class WatchResponseAlarmPayload(BaseModel):
    contact_id: str
    time_since_spawn_ms: int = Field(..., ge=0)
    time_since_inspection_ms: int = Field(..., ge=0)


class WatchScanPerformedPayload(BaseModel):
    scan_area: dict[str, float]  # {bearing_start, bearing_end, range_max}
    duration_ms: int = Field(..., ge=0)
    contacts_in_view: list[str] = []


class WatchStandingOrdersChangedPayload(BaseModel):
    phase_number: int = Field(..., ge=1)
    change_time_ms: int = Field(..., ge=0)
    new_orders: list[str] = []
    previous_orders: list[str] = []
    acknowledged_at_ms: int = Field(..., ge=0)


class WatchSessionStartPayload(BaseModel):
    scenario_version: str
    duration_seconds: int = Field(..., ge=60, le=1800)


class WatchSessionEndPayload(BaseModel):
    status: Literal["completed", "incomplete", "abandoned"]
    contacts_total: int = Field(..., ge=0)
    responses_total: int = Field(..., ge=0)


# ============================================================================
# Union types for payload validation
# ============================================================================

GroceryPayload = (
    GroceryProductInspectedPayload
    | GroceryProductsComparedPayload
    | GroceryProductPurchasedPayload
    | GroceryProductDismissedPayload
    | GroceryTripAbandonedPayload
    | GroceryTripCompletedPayload
    | GroceryPlanRevisedPayload
    | GroceryPriceChangeNotificationPayload
    | GroceryRequirementChangeNotificationPayload
    | GrocerySessionStartPayload
    | GrocerySessionEndPayload
)

WatchPayload = (
    WatchContactSpawnedPayload
    | WatchContactSelectedPayload
    | WatchContactInspectedPayload
    | WatchResponseAllowPayload
    | WatchResponseChallengePayload
    | WatchResponseAlarmPayload
    | WatchScanPerformedPayload
    | WatchStandingOrdersChangedPayload
    | WatchSessionStartPayload
    | WatchSessionEndPayload
)


# ============================================================================
# Session Lifecycle Schemas
# ============================================================================

class SessionStartRequest(BaseModel):
    assignment_id: UUID
    client_version: Optional[str] = None
    device_fingerprint_hash: Optional[str] = None
    consent_version: str


class SessionStartResponse(BaseModel):
    session_id: UUID
    status: str
    started_at: datetime


class SessionCompleteRequest(BaseModel):
    status: Literal["completed", "abandoned"]


class SessionCompleteResponse(BaseModel):
    session_id: UUID
    status: str
    completed_at: datetime


class SessionAbandonRequest(BaseModel):
    reason: Optional[str] = None


class SessionOut(BaseModel):
    id: UUID
    assignment_id: UUID
    participant_id: UUID
    scenario_id: UUID
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    status: str
    client_version: Optional[str] = None
    device_fingerprint_hash: Optional[str] = None
    consent_version: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Calculated Features & Results Schemas
# ============================================================================

class CalculatedFeatureOut(BaseModel):
    id: UUID
    session_id: UUID
    feature_set_version: str
    features_json: dict[str, Any]
    computed_at: datetime

    model_config = {"from_attributes": True}


class ResultOut(BaseModel):
    id: UUID
    session_id: UUID
    game_id: str
    scenario_version: str
    summary_json: dict[str, Any]
    status: str
    finalized_at: Optional[datetime] = None
    finalized_by: Optional[UUID] = None

    model_config = {"from_attributes": True}


# ============================================================================
# Admin Analytics & Export Schemas
# ============================================================================

class AnalyticsSummaryRequest(BaseModel):
    game_id: Optional[str] = None
    scenario_id: Optional[UUID] = None
    participant_id: Optional[UUID] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None


class AnalyticsSummaryResponse(BaseModel):
    total_sessions: int
    completed_sessions: int
    abandoned_sessions: int
    incomplete_sessions: int
    total_participants: int
    avg_session_duration_ms: Optional[float] = None
    by_game: dict[str, dict[str, Any]] = {}
    by_scenario: dict[str, dict[str, Any]] = {}


class ExportRequest(BaseModel):
    game_id: Optional[str] = None
    scenario_id: Optional[UUID] = None
    participant_id: Optional[UUID] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    format: Literal["csv", "json"] = "csv"
    include_raw_events: bool = False


# ============================================================================
# Scenario Definition / Validation Helpers
# ============================================================================

class GroceryScenarioDefinition(BaseModel):
    initial_budget: float = Field(..., ge=10, le=1000)
    trip_count: int = Field(..., ge=1, le=5)
    products_per_trip: int = Field(..., ge=5, le=50)
    price_volatility: float = Field(..., ge=0.0, le=1.0)
    requirement_change_rate: int = Field(..., ge=0, le=5)
    essential_ratio: float = Field(..., ge=0.0, le=1.0)
    products: list[dict[str, Any]] = []
    requirements: list[dict[str, Any]] = []

    @field_validator("products", "requirements", mode="before")
    @classmethod
    def ensure_list(cls, v):
        if v is None:
            return []
        return v


class GroceryScenarioScoringRules(BaseModel):
    essential_first_weight: float = Field(default=1.0, ge=0)
    budget_utilization_weight: float = Field(default=1.0, ge=0)
    comparison_bonus: float = Field(default=0.1, ge=0)
    adaptation_penalty: float = Field(default=0.5, ge=0)
    decision_time_weight: float = Field(default=0.0)  # can be negative


class WatchScenarioDefinition(BaseModel):
    session_duration_seconds: int = Field(..., ge=60, le=1800)
    phase_definitions: list[dict[str, Any]] = []
    contact_spawn_schedule: list[dict[str, Any]] = []
    contact_templates: list[dict[str, Any]] = []
    false_contact_rate: float = Field(..., ge=0.0, le=0.3)
    stealth_contact_rate: float = Field(..., ge=0.0, le=0.3)

    @field_validator("phase_definitions", "contact_spawn_schedule", "contact_templates", mode="before")
    @classmethod
    def ensure_list(cls, v):
        if v is None:
            return []
        return v


class WatchScenarioScoringRules(BaseModel):
    detection_latency_weight: float = Field(default=1.0, ge=0)
    accuracy_weight: float = Field(default=1.0, ge=0)
    false_alarm_penalty: float = Field(default=1.0, ge=0)
    missed_event_penalty: float = Field(default=1.0, ge=0)
    rule_adaptation_weight: float = Field(default=0.5, ge=0)