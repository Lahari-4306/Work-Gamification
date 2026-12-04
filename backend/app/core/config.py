from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import List
import json
import os


class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Work Gamification"

    # CORS (accepted as a JSON array string, a comma-separated string, or a list)
    CORS_ORIGINS: str = '["http://localhost:5173", "http://localhost:3000"]'

    @property
    def cors_origins(self) -> List[str]:
        v = self.CORS_ORIGINS
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return [str(o) for o in parsed]
            except json.JSONDecodeError:
                pass
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return [str(o) for o in v]

    # Database (normalizes postgresql+psycopg:// to postgresql+asyncpg:// so the asyncpg driver installed in the image is used)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/workgamification")

    @field_validator("DATABASE_URL")
    @classmethod
    def _normalize_database_url(cls, v: str) -> str:
        if v.startswith(("postgresql+psycopg://", "postgresql+psycopg2://", "postgresql://", "postgres://")):
            scheme_end = v.index("://") + len("://")
            v = "postgresql+asyncpg://" + v[scheme_end:]
        # asyncpg does not accept sslmode query param; SSL is handled via connect_args ssl_context.
        if "sslmode=" in v:
            parts = v.split("?")
            base = parts[0]
            params = [p for p in parts[1].split("&") if not p.startswith("sslmode=")] if len(parts) > 1 else []
            v = base + ("?" + "&".join(params) if params else "")
        return v

    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
    JWT_PRIVATE_KEY: str = os.getenv("JWT_PRIVATE_KEY", "")
    JWT_PUBLIC_KEY: str = os.getenv("JWT_PUBLIC_KEY", "")
    REFRESH_TOKEN_SECRET: str = os.getenv("REFRESH_TOKEN_SECRET", "dev-refresh-secret")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15

    # Rate limiting
    RATE_LIMIT_REDIS_URL: str = os.getenv("RATE_LIMIT_REDIS_URL", "")

    # Logging
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

    # Sentry
    SENTRY_DSN: str = os.getenv("SENTRY_DSN", "")

    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()