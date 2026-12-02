"""Rate limiter configuration."""
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.config import settings

# Global rate limiter - uses Redis if configured, otherwise in-memory
_storage_uri = settings.RATE_LIMIT_REDIS_URL if settings.RATE_LIMIT_REDIS_URL else "memory://"
limiter = Limiter(
    key_func=get_remote_address,
    storage_uri=_storage_uri,
    default_limits=["100/minute"],
)
# Expose storage_uri for test introspection
limiter._storage_uri = _storage_uri