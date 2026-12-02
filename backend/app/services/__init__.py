from app.services.auth_service import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    generate_temporary_password,
    hash_password,
    verify_password,
    verify_refresh_token,
    rotate_refresh_token,
    revoke_all_user_tokens,
    revoke_token_family,
)
from app.services.event_validator import (
    validate_event_batch,
    validate_event_payload,
    validate_elapsed_monotonic,
    validate_game_id_consistency,
    EventValidationError,
)
from app.services.feature_calculator import (
    calculate_grocery_features,
    calculate_watch_features,
    calculate_features_for_session,
)
from app.services.grocery_game import (
    generate_products_for_trip,
    generate_requirements,
    create_initial_session_state as grocery_create_initial_state,
    create_trip_transition_state,
    validate_purchase,
    calculate_grocery_score,
    validate_scenario_definition as validate_grocery_definition,
    validate_scenario_scoring_rules as validate_grocery_scoring,
)
from app.services.watch_game import (
    generate_contact_spawn_schedule,
    get_contact_spawn_events_up_to,
    create_initial_session_state as watch_create_initial_state,
    update_session_state,
    get_correct_response,
    calculate_watch_score,
    validate_scenario_definition as validate_watch_definition,
    validate_scenario_scoring_rules as validate_watch_scoring,
)

__all__ = [
    "create_access_token",
    "create_refresh_token",
    "decode_access_token",
    "generate_temporary_password",
    "hash_password",
    "verify_password",
    "verify_refresh_token",
    "rotate_refresh_token",
    "revoke_all_user_tokens",
    "revoke_token_family",
    # Event validation
    "validate_event_batch",
    "validate_event_payload",
    "validate_elapsed_monotonic",
    "validate_game_id_consistency",
    "EventValidationError",
    # Feature calculation
    "calculate_grocery_features",
    "calculate_watch_features",
    "calculate_features_for_session",
    # Grocery game
    "generate_products_for_trip",
    "generate_requirements",
    "grocery_create_initial_state",
    "create_trip_transition_state",
    "validate_purchase",
    "calculate_grocery_score",
    "validate_grocery_definition",
    "validate_grocery_scoring",
    # Watch game
    "generate_contact_spawn_schedule",
    "get_contact_spawn_events_up_to",
    "watch_create_initial_state",
    "update_session_state",
    "get_correct_response",
    "calculate_watch_score",
    "validate_watch_definition",
    "validate_watch_scoring",
]