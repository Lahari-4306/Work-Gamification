from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.core.rate_limiter import limiter
from app.database.session import engine
from app.api import (
    auth_router,
    admin_router,
    assignments_router,
    assignments_participant_router,
    scenarios_router,
    scenarios_participant_router,
    games_router,
    analytics_router,
)

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging(settings.LOG_LEVEL)
    logger.info("Application startup", environment=settings.ENVIRONMENT)
    yield
    await engine.dispose()
    logger.info("Application shutdown")


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Include routers
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(assignments_router)
app.include_router(assignments_participant_router)
app.include_router(scenarios_router)
app.include_router(scenarios_participant_router)
app.include_router(games_router)
app.include_router(analytics_router)


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": settings.PROJECT_NAME}


@app.get(settings.API_V1_STR + "/health")
async def api_health_check():
    return {"status": "healthy", "service": settings.PROJECT_NAME}