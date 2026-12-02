from app.api.deps import get_current_user, require_admin, require_participant

# Routers
from app.api.auth import router as auth_router
from app.api.admin import router as admin_router
from app.api.assignments import router as assignments_router, participant_router as assignments_participant_router
from app.api.scenarios import router as scenarios_router, participant_router as scenarios_participant_router
from app.api.games import router as games_router
from app.api.analytics import router as analytics_router

__all__ = [
    "get_current_user",
    "require_admin",
    "require_participant",
    "auth_router",
    "admin_router",
    "assignments_router",
    "assignments_participant_router",
    "scenarios_router",
    "scenarios_participant_router",
    "games_router",
    "analytics_router",
]