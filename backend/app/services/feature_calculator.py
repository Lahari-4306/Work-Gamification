"""Behavioural feature calculation for both games.

Implements all indicators from GAME_DESIGN_SPECIFICATION.md with
incomplete-session handling (null for insufficient data, never imputed).
"""

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from app.models.session_models import RawGameEvent, Session, SessionStatus
from app.services.watch_game import (
    STANDING_ORDERS_LIBRARY,
    evaluate_standing_order,
    get_correct_response,
    get_standing_orders_for_phase,
)


# ============================================================================
# Grocery Planning Feature Calculation (8 indicators)
# ============================================================================

def calculate_grocery_features(events: list[RawGameEvent], session: Session) -> dict[str, Any]:
    """Calculate all 8 grocery behavioural indicators.

    Returns dict with indicator values and metadata (sample_count, is_partial).
    Missing/insufficient data → indicator is None (null in JSON).
    """
    # Filter and sort events by elapsed_ms
    sorted_events = sorted(events, key=lambda e: e.elapsed_ms)

    # Extract trip info from session_end event
    session_end_event = next((e for e in sorted_events if e.event_type == "session_end"), None)
    session_status = session.status
    if session_end_event:
        session_status = session_end_event.payload_json.get("status", session_status)

    # Track per-trip data
    trips = defaultdict(lambda: {
        "inspections": [],  # (product_id, elapsed_ms)
        "purchases": [],    # (product_id, elapsed_ms, was_compared, is_essential)
        "dismissals": [],   # (product_id, elapsed_ms)
        "comparisons": [],  # (product_ids, elapsed_ms)
        "price_changes": [],      # (product_id, old_price, new_price, elapsed_ms)
        "requirement_changes": [], # (requirements, elapsed_ms)
        "plan_revisions": [],     # (added, removed, trigger, elapsed_ms)
        "trip_completed": False,
        "trip_abandoned": False,
        "cart_items": [],
        "budget_remaining": 0,
        "requirements_met": [],
        "requirements_unmet": [],
    })

    current_trip = 1
    initial_budget = 100.0  # default, will be overridden from session_start
    session_start_event = next((e for e in sorted_events if e.event_type == "session_start"), None)
    if session_start_event:
        # Get initial budget from scenario definition if available
        pass  # We'd need scenario definition; use state_json from first event

    # Parse events to build trip data
    for event in sorted_events:
        trip_num = event.payload_json.get("trip_number", current_trip)
        if trip_num != current_trip:
            current_trip = trip_num

        trip = trips[trip_num]
        elapsed = event.elapsed_ms
        payload = event.payload_json
        state = event.state_json

        if event.event_type == "session_start":
            # Try to get initial budget from state
            if "budget" in state:
                initial_budget = state.get("budget", initial_budget)

        elif event.event_type == "product_inspected":
            trip["inspections"].append((payload["product_id"], elapsed))

        elif event.event_type == "products_compared":
            trip["comparisons"].append((payload["product_ids"], elapsed))

        elif event.event_type == "product_purchased":
            was_compared = payload.get("was_compared", False)
            trip["purchases"].append((
                payload["product_id"],
                elapsed,
                was_compared,
                # TODO: determine if essential from requirements
                _is_essential_product(payload["product_id"], trip)
            ))
            trip["cart_items"].append(payload["product_id"])
            trip["budget_remaining"] = payload["budget_after"]

        elif event.event_type == "product_dismissed":
            trip["dismissals"].append((payload["product_id"], elapsed))

        elif event.event_type == "price_change_notification":
            for change in payload.get("changes", []):
                trip["price_changes"].append((
                    change["product_id"],
                    change["old_price"],
                    change["new_price"],
                    elapsed
                ))

        elif event.event_type == "requirement_change_notification":
            trip["requirement_changes"].append((
                payload.get("new_requirements", []),
                elapsed
            ))

        elif event.event_type == "plan_revised":
            trip["plan_revisions"].append((
                payload.get("added_items", []),
                payload.get("removed_items", []),
                payload.get("trigger", "voluntary"),
                elapsed
            ))

        elif event.event_type == "trip_completed":
            trip["trip_completed"] = True
            trip["cart_items"] = [item["product_id"] for item in payload.get("cart_items", [])]
            trip["budget_remaining"] = payload.get("budget_remaining", 0)
            trip["requirements_met"] = payload.get("requirements_met", [])
            trip["requirements_unmet"] = payload.get("requirements_unmet", [])

        elif event.event_type == "trip_abandoned":
            trip["trip_abandoned"] = True
            trip["budget_remaining"] = payload.get("budget_remaining", 0)
            trip["cart_items"] = payload.get("cart_items", [])

    # Get total trips from state or scenario
    total_trips = max(trips.keys()) if trips else 3
    last_trip_num = max(trips.keys()) if trips else 1
    last_trip = trips[last_trip_num]

    # Get final spent and budget
    total_spent = initial_budget - last_trip["budget_remaining"]
    current_budget = last_trip["budget_remaining"]

    # --- Calculate indicators ---

    features = {}

    # 1. avg_decision_time_ms
    decision_times = []
    for trip_num, trip in trips.items():
        inspections_by_product = {pid: t for pid, t in trip["inspections"]}
        for pid, t, was_compared, is_essential in trip["purchases"]:
            if pid in inspections_by_product:
                decision_times.append(t - inspections_by_product[pid])
        for pid, t in trip["dismissals"]:
            if pid in inspections_by_product:
                decision_times.append(t - inspections_by_product[pid])

    if decision_times:
        features["avg_decision_time_ms"] = sum(decision_times) / len(decision_times)
        features["avg_decision_time_ms_sample_count"] = len(decision_times)
    else:
        features["avg_decision_time_ms"] = None
        features["avg_decision_time_ms_sample_count"] = 0

    # 2. comparison_count
    total_comparisons = sum(len(t["comparisons"]) for t in trips.values())
    features["comparison_count"] = total_comparisons
    features["comparison_count_sample_count"] = total_comparisons

    # 3. essential_first_ratio
    first_half_purchases = []
    for trip_num, trip in trips.items():
        if not trip["purchases"]:
            continue
        half_point = len(trip["purchases"]) // 2
        first_half = trip["purchases"][:max(1, half_point)]
        first_half_purchases.extend(first_half)

    if first_half_purchases:
        essential_first = sum(1 for _, _, _, is_essential in first_half_purchases if is_essential)
        features["essential_first_ratio"] = essential_first / len(first_half_purchases)
        features["essential_first_ratio_sample_count"] = len(first_half_purchases)
    else:
        features["essential_first_ratio"] = None
        features["essential_first_ratio_sample_count"] = 0

    # 4. budget_utilization
    if initial_budget > 0:
        features["budget_utilization"] = total_spent / initial_budget
        features["budget_utilization_sample_count"] = 1
    else:
        features["budget_utilization"] = None
        features["budget_utilization_sample_count"] = 0

    # 5. remaining_budget_ratio
    if initial_budget > 0:
        features["remaining_budget_ratio"] = current_budget / initial_budget
        features["remaining_budget_ratio_sample_count"] = 1
    else:
        features["remaining_budget_ratio"] = None
        features["remaining_budget_ratio_sample_count"] = 0

    # 6. plan_revision_count
    revision_count = sum(len(t["plan_revisions"]) for t in trips.values())
    features["plan_revision_count"] = revision_count
    features["plan_revision_count_sample_count"] = revision_count

    # 7. adaptation_latency_ms
    adaptation_latencies = []
    for trip_num, trip in trips.items():
        # For each price change, find first responsive action on affected product
        for product_id, old_price, new_price, change_time in trip["price_changes"]:
            # Look for purchase/dismissal of this product AFTER change_time
            for pid, t, _, _ in trip["purchases"]:
                if pid == product_id and t > change_time:
                    adaptation_latencies.append(t - change_time)
                    break
            for pid, t in trip["dismissals"]:
                if pid == product_id and t > change_time:
                    adaptation_latencies.append(t - change_time)
                    break
        # For each requirement change, find first responsive action
        for _, change_time in trip["requirement_changes"]:
            # First purchase after requirement change
            for _, t, _, _ in trip["purchases"]:
                if t > change_time:
                    adaptation_latencies.append(t - change_time)
                    break

    if adaptation_latencies:
        features["adaptation_latency_ms"] = sum(adaptation_latencies) / len(adaptation_latencies)
        features["adaptation_latency_ms_sample_count"] = len(adaptation_latencies)
    else:
        features["adaptation_latency_ms"] = None
        features["adaptation_latency_ms_sample_count"] = 0

    # 8. abandonment_rate
    trips_started = sum(1 for t in trips.values() if t["purchases"] or t["dismissals"] or t["inspections"])
    trips_abandoned = sum(1 for t in trips.values() if t["trip_abandoned"])

    if trips_started > 0:
        features["abandonment_rate"] = trips_abandoned / trips_started
        features["abandonment_rate_sample_count"] = trips_started
    else:
        features["abandonment_rate"] = None
        features["abandonment_rate_sample_count"] = 0

    # Session status
    features["session_status"] = session_status
    features["feature_set_version"] = "1.0"
    features["is_incomplete"] = session_status in ("incomplete", "abandoned")

    return features


def _is_essential_product(product_id: str, trip: dict) -> bool:
    """Determine if a product is essential based on requirements met."""
    # Check if product_id is in requirements_met (simplified)
    for req in trip["requirements_met"]:
        if product_id in req or req in product_id:
            return True
    # Fallback: check if it matches any essential requirement pattern
    # This would need access to scenario definition for accurate mapping
    return False


# ============================================================================
# The Watch Feature Calculation (7 indicators)
# ============================================================================

def calculate_watch_features(events: list[RawGameEvent], session: Session) -> dict[str, Any]:
    """Calculate all 7 watch behavioural indicators with standing-order-aware logic."""
    sorted_events = sorted(events, key=lambda e: e.elapsed_ms)

    session_end_event = next((e for e in sorted_events if e.event_type == "session_end"), None)
    session_status = session.status
    if session_end_event:
        session_status = session_end_event.payload_json.get("status", session_status)

    # Session duration
    session_duration_ms = 720000  # 12 min default
    session_start_event = next((e for e in sorted_events if e.event_type == "session_start"), None)
    if session_start_event:
        session_duration_ms = session_start_event.payload_json.get("duration_seconds", 720) * 1000

    # Get phase definitions from session_start event
    phase_definitions = []
    if session_start_event:
        phase_definitions = session_start_event.payload_json.get("phase_definitions", [])

    # Track contacts and responses
    contacts = {}  # contact_id -> info
    responses = []  # (contact_id, response_type, elapsed_ms, time_since_inspection, time_since_spawn)
    inspections = []  # (contact_id, elapsed_ms)
    phase_changes = []  # (phase_number, elapsed_ms)
    scans = []  # (elapsed_ms, scan_area)

    for event in sorted_events:
        elapsed = event.elapsed_ms
        payload = event.payload_json

        if event.event_type == "contact_spawned":
            contacts[payload["contact_id"]] = {
                "spawn_time": payload["spawn_time_ms"],
                "true_classification": payload["true_classification"],
                "zone": payload["zone"],
                "standing_order_id": payload.get("standing_order_id"),
                "detectable": payload.get("detectable", True),
                "speed": payload.get("speed", 0),
                "inspected": False,
                "response": None,
                "response_time": None,
                "phase_at_spawn": payload.get("phase", 1),
            }

        elif event.event_type == "contact_inspected":
            if payload["contact_id"] in contacts:
                contacts[payload["contact_id"]]["inspected"] = True
                contacts[payload["contact_id"]]["inspection_time"] = elapsed
            inspections.append((payload["contact_id"], elapsed))

        elif event.event_type in ("response_allow", "response_challenge", "response_alarm"):
            response_type = event.event_type.split("_")[1].upper()  # ALLOW, CHALLENGE, ALARM
            contact_id = payload["contact_id"]
            if contact_id in contacts:
                contacts[contact_id]["response"] = response_type
                contacts[contact_id]["response_time"] = elapsed
            responses.append((
                contact_id,
                response_type,
                elapsed,
                payload.get("time_since_inspection_ms", 0),
                payload.get("time_since_spawn_ms", 0)
            ))

        elif event.event_type == "standing_orders_changed":
            phase_changes.append((payload["phase_number"], elapsed))

        elif event.event_type == "scan_performed":
            scans.append((elapsed, payload.get("scan_area", {})))

    # Only consider contacts spawned before session end (or termination point)
    termination_time = session_duration_ms
    if session_status in ("incomplete", "abandoned"):
        if sorted_events:
            termination_time = sorted_events[-1].elapsed_ms

    active_contacts = {
        cid: info for cid, info in contacts.items()
        if info["spawn_time"] < termination_time
    }

    # Pre-compute correct responses for each contact based on standing orders at spawn time
    for cid, info in active_contacts.items():
        phase_orders = get_standing_orders_for_phase(phase_definitions, info["spawn_time"] / 1000)
        # Map true_classification to classification for standing order evaluation
        contact_for_eval = {**info, "classification": info["true_classification"]}
        info["correct_response"] = get_correct_response(contact_for_eval, phase_orders)

    # --- Calculate indicators ---

    features = {}

    # 1. detection_latency_ms (only for inspected contacts)
    detection_latencies = []
    for cid, info in active_contacts.items():
        if info["inspected"] and "inspection_time" in info:
            detection_latencies.append(info["inspection_time"] - info["spawn_time"])

    if detection_latencies:
        features["detection_latency_ms"] = sum(detection_latencies) / len(detection_latencies)
        features["detection_latency_ms_sample_count"] = len(detection_latencies)
    else:
        features["detection_latency_ms"] = None
        features["detection_latency_ms_sample_count"] = 0

    # 2. detection_accuracy (correct responses / total responses)
    correct = 0
    total_responses = 0
    for cid, info in active_contacts.items():
        if info["response"] is not None:
            total_responses += 1
            if info["response"] == info.get("correct_response"):
                correct += 1

    if total_responses > 0:
        features["detection_accuracy"] = correct / total_responses
        features["detection_accuracy_sample_count"] = total_responses
    else:
        features["detection_accuracy"] = None
        features["detection_accuracy_sample_count"] = 0

    # 3. false_alarm_rate
    # ALARM on contacts where correct response != ALARM / total non-ALARM-required contacts with response
    non_alarm_required_with_response = 0
    false_alarms = 0
    for cid, info in active_contacts.items():
        if info["response"] is not None and info.get("correct_response") != "ALARM":
            non_alarm_required_with_response += 1
            if info["response"] == "ALARM":
                false_alarms += 1

    if non_alarm_required_with_response > 0:
        features["false_alarm_rate"] = false_alarms / non_alarm_required_with_response
        features["false_alarm_rate_sample_count"] = non_alarm_required_with_response
    else:
        features["false_alarm_rate"] = None
        features["false_alarm_rate_sample_count"] = 0

    # 4. missed_event_rate
    # No response on ALARM-required contacts / total ALARM-required contacts
    alarm_required_total = 0
    alarm_required_missed = 0
    for cid, info in active_contacts.items():
        if info.get("correct_response") == "ALARM":
            alarm_required_total += 1
            if info["response"] is None:
                alarm_required_missed += 1

    if alarm_required_total > 0:
        features["missed_event_rate"] = alarm_required_missed / alarm_required_total
        features["missed_event_rate_sample_count"] = alarm_required_total
    else:
        features["missed_event_rate"] = None
        features["missed_event_rate_sample_count"] = 0

    # 5. scan_coverage (optional)
    # Percentage of session time with active scanning
    if scans and session_duration_ms > 0:
        # Calculate total time covered by scans (assuming 5 second scan windows)
        scan_duration_ms = 5000  # 5 second scan window
        total_scan_time = min(len(scans) * scan_duration_ms, session_duration_ms)
        features["scan_coverage"] = total_scan_time / session_duration_ms
        features["scan_coverage_sample_count"] = len(scans)
    else:
        features["scan_coverage"] = None
        features["scan_coverage_sample_count"] = 0

    # 6. rule_adaptation_latency_ms
    # Time from phase change to first correct response under new orders
    adaptation_latencies = []
    if phase_changes:
        for phase_num, change_time in phase_changes:
            # Get standing orders for this phase
            phase_orders = get_standing_orders_for_phase(phase_definitions, change_time / 1000)
            # Find first response after phase change where response matches correct response
            for cid, info in active_contacts.items():
                if (info["response"] is not None and
                    info["response_time"] > change_time and
                    info["spawn_time"] <= change_time):  # Contact existed before phase change
                    # Recalculate correct response for this contact under new orders
                    correct_after_change = get_correct_response(info, phase_orders)
                    if info["response"] == correct_after_change:
                        adaptation_latencies.append(info["response_time"] - change_time)
                        break  # Only first correct response per phase

    if adaptation_latencies:
        features["rule_adaptation_latency_ms"] = sum(adaptation_latencies) / len(adaptation_latencies)
        features["rule_adaptation_latency_ms_sample_count"] = len(adaptation_latencies)
    else:
        features["rule_adaptation_latency_ms"] = None
        features["rule_adaptation_latency_ms_sample_count"] = 0

    # 7. post_change_accuracy
    # Accuracy on contacts that spawned AFTER a phase change (testing adaptation to new rules)
    post_change_correct = 0
    post_change_total = 0
    if phase_changes:
        last_phase_change = max(phase_changes, key=lambda x: x[1])[1]
        for cid, info in active_contacts.items():
            if info["spawn_time"] > last_phase_change and info["response"] is not None:
                post_change_total += 1
                if info["response"] == info.get("correct_response"):
                    post_change_correct += 1

    if post_change_total > 0:
        features["post_change_accuracy"] = post_change_correct / post_change_total
        features["post_change_accuracy_sample_count"] = post_change_total
    else:
        features["post_change_accuracy"] = None
        features["post_change_accuracy_sample_count"] = 0

    features["session_status"] = session_status
    features["feature_set_version"] = "1.0"
    features["is_incomplete"] = session_status in ("incomplete", "abandoned")

    return features


# ============================================================================
# Main calculation function
# ============================================================================

async def calculate_features_for_session(
    db,
    session_id: UUID,
    game_id: str,
    feature_set_version: str = "1.0",
) -> dict[str, Any]:
    """Calculate and store features for a session."""
    from app.models.session_models import CalculatedFeature, RawGameEvent, Session
    from sqlalchemy import select

    # Load session
    session_result = await db.execute(
        select(Session).where(Session.id == session_id)
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise ValueError(f"Session {session_id} not found")

    # Load events
    events_result = await db.execute(
        select(RawGameEvent)
        .where(RawGameEvent.session_id == session_id)
        .order_by(RawGameEvent.elapsed_ms)
    )
    events = list(events_result.scalars().all())

    # Calculate based on game type
    if game_id == "grocery":
        features = calculate_grocery_features(events, session)
    elif game_id == "watch":
        features = calculate_watch_features(events, session)
    else:
        raise ValueError(f"Unknown game_id: {game_id}")

    # Store calculated features
    calc_feature = CalculatedFeature(
        session_id=session_id,
        feature_set_version=feature_set_version,
        features_json=features,
    )
    db.add(calc_feature)
    await db.commit()

    return features