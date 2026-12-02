"""Event schema validation for game events."""

from typing import Any, Literal

from pydantic import ValidationError

from app.schemas.game_schemas import (
    GameEventCreate,
    GroceryPayload,
    WatchPayload,
)


# Event type to payload model mapping
GROCERY_EVENT_PAYLOADS = {
    "product_inspected": "product_inspected",
    "products_compared": "products_compared",
    "product_purchased": "product_purchased",
    "product_dismissed": "product_dismissed",
    "trip_abandoned": "trip_abandoned",
    "trip_completed": "trip_completed",
    "plan_revised": "plan_revised",
    "price_change_notification": "price_change_notification",
    "requirement_change_notification": "requirement_change_notification",
    "session_start": "session_start",
    "session_end": "session_end",
}

WATCH_EVENT_PAYLOADS = {
    "contact_spawned": "contact_spawned",
    "contact_selected": "contact_selected",
    "contact_inspected": "contact_inspected",
    "response_allow": "response_allow",
    "response_challenge": "response_challenge",
    "response_alarm": "response_alarm",
    "scan_performed": "scan_performed",
    "standing_orders_changed": "standing_orders_changed",
    "session_start": "session_start",
    "session_end": "session_end",
}

# Payload model names to actual classes
from app.schemas.game_schemas import (
    GroceryProductInspectedPayload,
    GroceryProductsComparedPayload,
    GroceryProductPurchasedPayload,
    GroceryProductDismissedPayload,
    GroceryTripAbandonedPayload,
    GroceryTripCompletedPayload,
    GroceryPlanRevisedPayload,
    GroceryPriceChangeNotificationPayload,
    GroceryRequirementChangeNotificationPayload,
    GrocerySessionStartPayload,
    GrocerySessionEndPayload,
    WatchContactSpawnedPayload,
    WatchContactSelectedPayload,
    WatchContactInspectedPayload,
    WatchResponseAllowPayload,
    WatchResponseChallengePayload,
    WatchResponseAlarmPayload,
    WatchScanPerformedPayload,
    WatchStandingOrdersChangedPayload,
    WatchSessionStartPayload,
    WatchSessionEndPayload,
)

GROCERY_PAYLOAD_MODELS = {
    "product_inspected": GroceryProductInspectedPayload,
    "products_compared": GroceryProductsComparedPayload,
    "product_purchased": GroceryProductPurchasedPayload,
    "product_dismissed": GroceryProductDismissedPayload,
    "trip_abandoned": GroceryTripAbandonedPayload,
    "trip_completed": GroceryTripCompletedPayload,
    "plan_revised": GroceryPlanRevisedPayload,
    "price_change_notification": GroceryPriceChangeNotificationPayload,
    "requirement_change_notification": GroceryRequirementChangeNotificationPayload,
    "session_start": GrocerySessionStartPayload,
    "session_end": GrocerySessionEndPayload,
}

WATCH_PAYLOAD_MODELS = {
    "contact_spawned": WatchContactSpawnedPayload,
    "contact_selected": WatchContactSelectedPayload,
    "contact_inspected": WatchContactInspectedPayload,
    "response_allow": WatchResponseAllowPayload,
    "response_challenge": WatchResponseChallengePayload,
    "response_alarm": WatchResponseAlarmPayload,
    "scan_performed": WatchScanPerformedPayload,
    "standing_orders_changed": WatchStandingOrdersChangedPayload,
    "session_start": WatchSessionStartPayload,
    "session_end": WatchSessionEndPayload,
}


class EventValidationError(Exception):
    """Raised when event validation fails."""
    def __init__(self, event_id: str, event_type: str, errors: list[dict[str, Any]]):
        self.event_id = event_id
        self.event_type = event_type
        self.errors = errors
        super().__init__(f"Validation failed for event {event_id} ({event_type}): {errors}")


def validate_event_payload(
    game_id: Literal["grocery", "watch"],
    event_type: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    """Validate event payload against the appropriate schema.

    Returns the validated payload dict (may have defaults filled in).
    Raises EventValidationError on failure.
    """
    if game_id == "grocery":
        models = GROCERY_PAYLOAD_MODELS
        valid_types = GROCERY_EVENT_PAYLOADS
    elif game_id == "watch":
        models = WATCH_PAYLOAD_MODELS
        valid_types = WATCH_EVENT_PAYLOADS
    else:
        raise EventValidationError("", "", [{"msg": f"Unknown game_id: {game_id}"}])

    if event_type not in valid_types:
        raise EventValidationError("", event_type, [{"msg": f"Unknown event_type for {game_id}: {event_type}"}])

    model = models[event_type]
    try:
        validated = model.model_validate(payload)
        return validated.model_dump()
    except ValidationError as e:
        errors = []
        for err in e.errors():
            errors.append({
                "loc": err["loc"],
                "msg": err["msg"],
                "type": err["type"],
            })
        raise EventValidationError("", event_type, errors)


def validate_event_batch(
    events: list[GameEventCreate],
    session_game_id: Literal["grocery", "watch"],
) -> tuple[list[GameEventCreate], list[dict[str, Any]]]:
    """Validate a batch of events.

    Returns tuple of (valid_events, errors).
    Each error dict contains: event_id, event_type, errors.
    """
    valid_events = []
    errors = []

    for event in events:
        try:
            # Validate envelope fields
            if event.event_schema_version != "1.0":
                errors.append({
                    "event_id": event.event_id,
                    "event_type": event.event_type,
                    "errors": [{"msg": f"Unsupported schema version: {event.event_schema_version}"}],
                })
                continue

            # Validate payload
            validated_payload = validate_event_payload(
                session_game_id,
                event.event_type,
                event.payload_json,
            )
            # Replace payload with validated version
            event.payload_json = validated_payload
            valid_events.append(event)

        except EventValidationError as e:
            errors.append({
                "event_id": e.event_id or event.event_id,
                "event_type": e.event_type or event.event_type,
                "errors": e.errors,
            })
        except Exception as e:
            errors.append({
                "event_id": event.event_id,
                "event_type": event.event_type,
                "errors": [{"msg": f"Unexpected validation error: {str(e)}"}],
            })

    return valid_events, errors


def validate_elapsed_monotonic(events: list[GameEventCreate]) -> list[dict[str, Any]]:
    """Validate that elapsed_ms is monotonic within the batch.

    Returns list of errors (empty if valid).
    """
    errors = []
    last_elapsed = -1
    for event in events:
        if event.elapsed_ms < last_elapsed:
            errors.append({
                "event_id": event.event_id,
                "event_type": event.event_type,
                "errors": [{"msg": f"elapsed_ms not monotonic: {event.elapsed_ms} < {last_elapsed}"}],
            })
        last_elapsed = max(last_elapsed, event.elapsed_ms)
    return errors


def validate_game_id_consistency(
    events: list[GameEventCreate],
    expected_game_id: Literal["grocery", "watch"],
) -> list[dict[str, Any]]:
    """Validate that all events have the correct game_id in their payload context.

    Since game_id isn't in the envelope, we check event_type belongs to the right game.
    """
    errors = []
    if expected_game_id == "grocery":
        valid_types = set(GROCERY_EVENT_PAYLOADS.keys())
    else:
        valid_types = set(WATCH_EVENT_PAYLOADS.keys())

    for event in events:
        if event.event_type not in valid_types:
            errors.append({
                "event_id": event.event_id,
                "event_type": event.event_type,
                "errors": [{"msg": f"Event type '{event.event_type}' not valid for game '{expected_game_id}'"}],
            })
    return errors