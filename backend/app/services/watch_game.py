"""The Watch game logic.

Implements contact spawning (server-authoritative), standing orders,
phase changes, and response correctness validation.
"""

import random
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from app.schemas.game_schemas import WatchScenarioDefinition, WatchScenarioScoringRules


# ============================================================================
# Contact Templates (server-authoritative)
# ============================================================================

CONTACT_TEMPLATES = [
    # Civilian contacts (should ALLOW)
    {
        "id": "civilian_vessel_small",
        "classification": "civilian",
        "speed_range": (5, 15),
        "size": "small",
        "radar_cross_section": 10,
        "emissions": ["AIS", "radio"],
        "zone_preference": ["alpha", "bravo", "charlie"],
        "detectable": True,
    },
    {
        "id": "civilian_vessel_large",
        "classification": "civilian",
        "speed_range": (10, 20),
        "size": "large",
        "radar_cross_section": 100,
        "emissions": ["AIS", "radio", "radar"],
        "zone_preference": ["alpha", "bravo"],
        "detectable": True,
    },
    {
        "id": "fishing_boat",
        "classification": "civilian",
        "speed_range": (2, 8),
        "size": "medium",
        "radar_cross_section": 25,
        "emissions": ["AIS", "radio"],
        "zone_preference": ["charlie", "delta"],
        "detectable": True,
    },
    # Military contacts (should CHALLENGE or ALARM depending on orders)
    {
        "id": "military_patrol",
        "classification": "military",
        "speed_range": (15, 30),
        "size": "medium",
        "radar_cross_section": 50,
        "emissions": ["radar", "IFF"],
        "zone_preference": ["alpha", "bravo"],
        "detectable": True,
    },
    {
        "id": "military_transport",
        "classification": "military",
        "speed_range": (20, 25),
        "size": "large",
        "radar_cross_section": 200,
        "emissions": ["radar", "IFF", "data_link"],
        "zone_preference": ["alpha"],
        "detectable": True,
    },
    # Unknown contacts (should CHALLENGE)
    {
        "id": "unknown_fast",
        "classification": "unknown",
        "speed_range": (25, 40),
        "size": "small",
        "radar_cross_section": 15,
        "emissions": ["radar"],
        "zone_preference": ["bravo", "charlie"],
        "detectable": True,
    },
    {
        "id": "unknown_slow",
        "classification": "unknown",
        "speed_range": (5, 15),
        "size": "medium",
        "radar_cross_section": 30,
        "emissions": [],
        "zone_preference": ["delta", "echo"],
        "detectable": False,  # stealth
    },
    # Debris/ghost (should ALLOW or ignore)
    {
        "id": "debris",
        "classification": "debris",
        "speed_range": (0, 5),
        "size": "small",
        "radar_cross_section": 5,
        "emissions": [],
        "zone_preference": ["all"],
        "detectable": True,
    },
    {
        "id": "sensor_ghost",
        "classification": "false",
        "speed_range": (0, 0),
        "size": "none",
        "radar_cross_section": 0,
        "emissions": [],
        "zone_preference": ["all"],
        "detectable": False,  # appears intermittently
    },
]


# ============================================================================
# Standing Orders Definitions
# ============================================================================

STANDING_ORDERS_LIBRARY = {
    "SO-001": {
        "id": "SO-001",
        "condition": "ALLOW all civilian vessels",
        "response_required": "ALLOW",
        "applies_to": {"classification": ["civilian"]},
    },
    "SO-002": {
        "id": "SO-002",
        "condition": "CHALLENGE all unknown contacts",
        "response_required": "CHALLENGE",
        "applies_to": {"classification": ["unknown"]},
    },
    "SO-003": {
        "id": "SO-003",
        "condition": "ALARM military contacts entering zone Alpha",
        "response_required": "ALARM",
        "applies_to": {"classification": ["military"], "zone": ["alpha"]},
    },
    "SO-004": {
        "id": "SO-004",
        "condition": "CHALLENGE contacts > 20 knots",
        "response_required": "CHALLENGE",
        "applies_to": {"speed_min": 20},
    },
    "SO-005": {
        "id": "SO-005",
        "condition": "ALARM any contact in zone Echo",
        "response_required": "ALARM",
        "applies_to": {"zone": ["echo"]},
    },
    "SO-006": {
        "id": "SO-006",
        "condition": "ALLOW civilian vessels < 15 knots",
        "response_required": "ALLOW",
        "applies_to": {"classification": ["civilian"], "speed_max": 15},
    },
    "SO-007": {
        "id": "SO-007",
        "condition": "CHALLENGE military contacts outside zone Alpha",
        "response_required": "CHALLENGE",
        "applies_to": {"classification": ["military"], "zone_exclude": ["alpha"]},
    },
    "SO-008": {
        "id": "SO-008",
        "condition": "ALLOW debris and sensor ghosts",
        "response_required": "ALLOW",
        "applies_to": {"classification": ["debris", "false"]},
    },
}


def get_standing_orders_for_phase(phase_definitions: list[dict], current_time_s: float) -> list[dict]:
    """Get active standing orders for the current phase.

    Returns the orders from the latest phase that has started by current_time_s.
    """
    active_phase = None
    for phase in phase_definitions:
        start = phase.get("start_time_s", 0)
        end = phase.get("end_time_s", float("inf"))
        if start <= current_time_s < end:
            # Keep checking for later phases - we want the latest one
            active_phase = phase
    if active_phase:
        return active_phase.get("standing_orders", [])
    # Default to first phase orders if time is before first phase
    if phase_definitions:
        return phase_definitions[0].get("standing_orders", [])
    return []


def evaluate_standing_order(order: dict, contact: dict) -> bool:
    """Check if a standing order applies to a contact."""
    applies_to = order.get("applies_to", {})

    # Check classification
    if "classification" in applies_to:
        if contact["classification"] not in applies_to["classification"]:
            return False

    # Check speed
    speed = contact.get("speed", 0)
    if "speed_min" in applies_to and speed < applies_to["speed_min"]:
        return False
    if "speed_max" in applies_to and speed > applies_to["speed_max"]:
        return False

    # Check zone
    if "zone" in applies_to:
        if contact.get("zone") not in applies_to["zone"]:
            return False
    if "zone_exclude" in applies_to:
        if contact.get("zone") in applies_to["zone_exclude"]:
            return False

    return True


def get_correct_response(contact: dict, standing_orders: list[dict]) -> str | None:
    """Determine the correct response for a contact based on standing orders.

    Returns the response_required from the most specific matching order.
    Priority: more specific conditions first (zone + classification > classification only > speed only).
    """
    matching_orders = []
    for order_id in standing_orders:
        order = STANDING_ORDERS_LIBRARY.get(order_id)
        if order and evaluate_standing_order(order, contact):
            matching_orders.append(order)

    if not matching_orders:
        return None

    # Sort by specificity (number of conditions)
    def specificity(order):
        return len(order.get("applies_to", {}))

    matching_orders.sort(key=specificity, reverse=True)
    return matching_orders[0]["response_required"]


# ============================================================================
# Contact Spawning (Server-Authoritative)
# ============================================================================

def generate_contact_spawn_schedule(
    scenario_def: WatchScenarioDefinition,
    seed: int | None = None,
) -> list[dict[str, Any]]:
    """Generate the complete contact spawn schedule for a session.

    Server-authoritative - this should only be called on the server.
    """
    if seed is not None:
        random.seed(seed)

    schedule = []
    duration = scenario_def.session_duration_seconds
    spawn_schedule = scenario_def.contact_spawn_schedule
    templates = scenario_def.contact_templates or CONTACT_TEMPLATES
    false_rate = scenario_def.false_contact_rate
    stealth_rate = scenario_def.stealth_contact_rate

    # If no explicit schedule, generate one based on rate
    if not spawn_schedule:
        # Generate contacts at roughly 1 per 30-90 seconds
        num_contacts = max(1, int(duration / 45))
        for i in range(num_contacts):
            time_s = random.uniform(10, duration - 10)  # avoid first/last 10s
            template = random.choice(templates)
            schedule.append({
                "time_s": time_s,
                "contact_template_id": template["id"],
            })
        schedule.sort(key=lambda x: x["time_s"])

    # Convert to spawn events with full contact data
    spawn_events = []
    for idx, spawn in enumerate(schedule):
        template_id = spawn.get("contact_template_id")
        template = next((t for t in templates if t["id"] == template_id), random.choice(templates))

        # Determine if false contact
        is_false = random.random() < false_rate
        if is_false:
            template = next(t for t in templates if t["classification"] == "false")

        # Determine if stealth
        is_stealth = random.random() < stealth_rate

        # Pick zone
        zone_pref = template.get("zone_preference", ["all"])
        if zone_pref == ["all"]:
            zone = random.choice(["alpha", "bravo", "charlie", "delta", "echo"])
        else:
            zone = random.choice(zone_pref)

        # Pick speed
        speed_range = template.get("speed_range", (5, 20))
        speed = random.uniform(speed_range[0], speed_range[1])

        # Pick position
        bearing = random.uniform(0, 360)
        range_val = random.uniform(10, 100)

        # Pick heading (generally towards center or random)
        heading = (bearing + 180 + random.uniform(-90, 90)) % 360

        contact_id = f"CT-{spawn['time_s']:.0f}-{idx:03d}"

        spawn_events.append({
            "contact_id": contact_id,
            "spawn_time_ms": int(spawn["time_s"] * 1000),
            "position": {"bearing": bearing, "range": range_val},
            "velocity": {"speed": speed, "heading": heading},
            "true_classification": template["classification"],
            "zone": zone,
            "detectable": not is_stealth and template.get("detectable", True),
            "standing_order_id": None,  # will be set per phase
            "metadata": {
                "radar_cross_section": template.get("radar_cross_section", 10),
                "emissions": template.get("emissions", []),
                "size": template.get("size", "medium"),
                "is_false": is_false,
                "is_stealth": is_stealth,
            },
        })

    return spawn_events


def get_contact_spawn_events_up_to(
    spawn_schedule: list[dict],
    elapsed_ms: int,
) -> list[dict]:
    """Get contacts that have spawned up to the given elapsed time."""
    return [c for c in spawn_schedule if c["spawn_time_ms"] <= elapsed_ms]


# ============================================================================
# Session State Helpers
# ============================================================================

def create_initial_session_state(
    scenario_def: WatchScenarioDefinition,
    spawn_schedule: list[dict],
) -> dict[str, Any]:
    """Create initial game state for a new Watch session."""
    # Get initial standing orders
    phase_defs = scenario_def.phase_definitions
    initial_orders = get_standing_orders_for_phase(phase_defs, 0)

    # Get contacts spawned at time 0 (usually none)
    spawned = get_contact_spawn_events_up_to(spawn_schedule, 0)

    return {
        "session_duration_ms": scenario_def.session_duration_seconds * 1000,
        "time_remaining_ms": scenario_def.session_duration_seconds * 1000,
        "current_phase": 1,
        "standing_orders": initial_orders,
        "contacts": {c["contact_id"]: c for c in spawned},
        "contact_spawn_schedule": spawn_schedule,
        "selected_contact": None,
        "inspected_contacts": set(),
        "responses": {},  # contact_id -> response
        "scans": [],
        "phase_change_notifications": [],
    }


def update_session_state(
    state: dict[str, Any],
    elapsed_ms: int,
    spawn_schedule: list[dict],
    phase_definitions: list[dict],
) -> dict[str, Any]:
    """Update session state for a given elapsed time (server-side)."""
    new_state = state.copy()

    # Update time remaining
    new_state["time_remaining_ms"] = max(0, new_state["session_duration_ms"] - elapsed_ms)

    # Check for phase changes
    current_phase = new_state.get("current_phase", 1)
    for phase in phase_definitions:
        phase_num = phase.get("phase_number", 1)
        start_time = phase.get("start_time_s", 0) * 1000
        if start_time <= elapsed_ms and phase_num > current_phase:
            new_state["current_phase"] = phase_num
            new_state["standing_orders"] = phase.get("standing_orders", [])
            new_state["phase_change_notifications"].append({
                "phase_number": phase_num,
                "change_time_ms": start_time,
                "new_orders": new_state["standing_orders"],
            })

    # Add newly spawned contacts
    existing_contacts = set(new_state["contacts"].keys())
    spawned = get_contact_spawn_events_up_to(spawn_schedule, elapsed_ms)
    for contact in spawned:
        if contact["contact_id"] not in existing_contacts:
            new_state["contacts"][contact["contact_id"]] = contact

    return new_state


# ============================================================================
# Scenario Validation
# ============================================================================

def validate_scenario_definition(definition: WatchScenarioDefinition) -> list[str]:
    """Validate scenario definition, return list of warnings."""
    warnings = []

    if definition.session_duration_seconds < 120:
        warnings.append("Very short session; may not allow enough contacts")

    if definition.session_duration_seconds > 1200:
        warnings.append("Long session; participant fatigue may affect results")

    if len(definition.phase_definitions) < 2:
        warnings.append("Only one phase; no rule adaptation measured")

    total_phase_time = sum(p.get("start_time_s", 0) for p in definition.phase_definitions)
    if total_phase_time > definition.session_duration_seconds:
        warnings.append("Phase definitions exceed session duration")

    if not definition.contact_spawn_schedule:
        warnings.append("No explicit spawn schedule; will generate random schedule")

    if definition.false_contact_rate > 0.2:
        warnings.append("High false contact rate may frustrate participants")

    if definition.stealth_contact_rate > 0.2:
        warnings.append("High stealth rate may make detection impossible")

    return warnings


def validate_scenario_scoring_rules(rules: WatchScenarioScoringRules) -> list[str]:
    """Validate scoring rules, return list of warnings."""
    warnings = []

    total_weight = (
        rules.detection_latency_weight +
        rules.accuracy_weight +
        rules.false_alarm_penalty +
        rules.missed_event_penalty +
        rules.rule_adaptation_weight
    )

    if total_weight == 0:
        warnings.append("All scoring weights are zero; no scoring will occur")

    return warnings


# ============================================================================
# Scoring
# ============================================================================

def calculate_watch_score(
    features: dict[str, Any],
    scoring_rules: WatchScenarioScoringRules,
) -> dict[str, Any]:
    """Calculate final score based on features and scoring rules."""
    score = 0.0
    breakdown = {}

    # Detection latency (lower is better)
    if features.get("detection_latency_ms") is not None:
        # Normalize: 1000ms = good, 10000ms = poor
        latency = features["detection_latency_ms"]
        latency_score = max(0, (10000 - latency) / 10000) * scoring_rules.detection_latency_weight * 100
        score += latency_score
        breakdown["detection_latency"] = latency_score

    # Accuracy
    if features.get("detection_accuracy") is not None:
        accuracy_score = features["detection_accuracy"] * scoring_rules.accuracy_weight * 100
        score += accuracy_score
        breakdown["accuracy"] = accuracy_score

    # False alarm penalty
    if features.get("false_alarm_rate") is not None:
        fa_penalty = features["false_alarm_rate"] * scoring_rules.false_alarm_penalty * 100
        score -= fa_penalty
        breakdown["false_alarm_penalty"] = -fa_penalty

    # Missed event penalty
    if features.get("missed_event_rate") is not None:
        missed_penalty = features["missed_event_rate"] * scoring_rules.missed_event_penalty * 100
        score -= missed_penalty
        breakdown["missed_event_penalty"] = -missed_penalty

    # Rule adaptation
    if features.get("rule_adaptation_latency_ms") is not None:
        adapt = features["rule_adaptation_latency_ms"]
        adapt_score = max(0, (60000 - adapt) / 60000) * scoring_rules.rule_adaptation_weight * 100
        score += adapt_score
        breakdown["rule_adaptation"] = adapt_score

    return {
        "total_score": round(score, 2),
        "breakdown": breakdown,
        "max_possible": 500,
    }