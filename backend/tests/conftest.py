"""Test configuration for backend tests.

Provides mocked async database sessions so tests can run without a live
PostgreSQL instance (remote Neon is prohibited).
"""

from typing import Any, AsyncGenerator
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.session import get_db
from app.models.models import User, UserRole


class MockAsyncSession:
    """Mock of sqlalchemy.ext.asyncio.AsyncSession for endpoint testing."""

    def __init__(self):
        self.users = {}  # Store users by ID for lookup
        self.added = []
        self.deleted = []
        self.committed = False
        self.refreshed = []
        self.executed_queries = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    def add(self, obj):
        """SQLAlchemy's add() is synchronous, not async."""
        if isinstance(obj, User):
            if obj.id is None:
                obj.id = uuid4()
            if obj.created_at is None:
                obj.created_at = datetime.now(timezone.utc)
            if obj.is_active is None:
                obj.is_active = True
            if obj.must_change_password is None:
                obj.must_change_password = False
            if obj.password_hash is None:
                obj.password_hash = "$2b$12$testhash"
            if obj.full_name is None:
                obj.full_name = "Test User"
            if obj.role is None:
                obj.role = UserRole.participant
            self.users[str(obj.id)] = obj
        self.added.append(obj)

    def _ensure_user_defaults(self, user):
        """Ensure user has all required fields for UserOut validation."""
        if user.created_at is None:
            user.created_at = datetime.now(timezone.utc)
        if user.must_change_password is None:
            user.must_change_password = False
        if user.is_active is None:
            user.is_active = True
        if user.password_hash is None:
            user.password_hash = "$2b$12$testhash"
        if user.full_name is None:
            user.full_name = "Test User"
        if user.role is None:
            user.role = UserRole.participant
        return user

    async def delete(self, obj):
        self.deleted.append(obj)

    async def commit(self):
        self.committed = True

    async def refresh(self, obj):
        self.refreshed.append(obj)

    async def flush(self):
        pass

    async def execute(self, query):
        self.executed_queries.append(query)
        qstr = str(query).lower()
        result = MagicMock()

        # Handle user lookup by email or id
        # Check query parameters first (for bind parameters like :email_1)
        if hasattr(query, 'compile'):
            try:
                compiled = query.compile()
                params = compiled.params if hasattr(compiled, 'params') else {}
                # Check for email parameter
                for key, value in params.items():
                    if 'email' in key.lower() and isinstance(value, str):
                        queried_email = value.lower()
                        for user in self.users.values():
                            if user.email.lower() == queried_email:
                                user = self._ensure_user_defaults(user)
                                result.scalar_one_or_none = lambda: user
                                return result
                        # Email found in params but no matching user - return None
                        result.scalar_one_or_none = lambda: None
                        return result
                    # Check for id parameter
                    if 'id' in key.lower() and value is not None:
                        queried_id = str(value)
                        for user in self.users.values():
                            if str(user.id) == queried_id:
                                user = self._ensure_user_defaults(user)
                                result.scalar_one_or_none = lambda: user
                                return result
                        result.scalar_one_or_none = lambda: None
                        return result
            except Exception:
                pass  # Fall through to string-based matching

        # Handle string-based query matching
        if "users" in qstr:
            if "email" in qstr:
                # Extract the email being queried from the query string
                # Query looks like: SELECT ... FROM users WHERE users.email = 'test@example.com'
                import re
                email_match = re.search(r"email\s*=\s*['\"]([^'\"]+)['\"]", qstr)
                if email_match:
                    queried_email = email_match.group(1).lower()
                    for user in self.users.values():
                        if user.email.lower() == queried_email:
                            user = self._ensure_user_defaults(user)
                            result.scalar_one_or_none = lambda: user
                            return result
                    # Email found in query but no matching user - return None
                    result.scalar_one_or_none = lambda: None
                    return result
                # No email pattern in query - fall through to ID check
            if "id" in qstr:
                # Extract ID from query string - check for bind parameters first
                for user in self.users.values():
                    if str(user.id) in qstr:
                        user = self._ensure_user_defaults(user)
                        result.scalar_one_or_none = lambda: user
                        return result
                # Also check for User.id == user_id pattern (common in get_current_user)
                # The query might be: SELECT ... FROM users WHERE users.id = :id_1
                # We'll check the params if available
                if hasattr(query, 'compile'):
                    try:
                        compiled = query.compile()
                        params = compiled.params if hasattr(compiled, 'params') else {}
                        for key, value in params.items():
                            if 'id' in key.lower() and value is not None:
                                queried_id = str(value)
                                for user in self.users.values():
                                    if str(user.id) == queried_id:
                                        user = self._ensure_user_defaults(user)
                                        result.scalar_one_or_none = lambda: user
                                        return result
                    except Exception:
                        pass
                result.scalar_one_or_none = lambda: None
                return result
            else:
                # Default: return first user if any (for general queries)
                if self.users:
                    first_user = self._ensure_user_defaults(next(iter(self.users.values())))
                    result.scalar_one_or_none = lambda: first_user
                    return result

        result.scalar_one_or_none = lambda: None
        result.scalars = MagicMock(return_value=MagicMock(all=lambda: []))
        return result

    async def rollback(self):
        pass


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    """Reset rate limiter storage between tests to avoid cross-test pollution."""
    from app.core.rate_limiter import limiter
    # Reset the in-memory storage only (skip Redis storage if Redis unavailable)
    if hasattr(limiter, '_storage') and hasattr(limiter._storage, 'reset'):
        # Only reset if using in-memory storage (not Redis)
        storage_uri = getattr(limiter, '_storage_uri', '')
        if 'memory' in storage_uri:
            limiter._storage.reset()
    yield
    # Also reset after test (only in-memory)
    if hasattr(limiter, '_storage') and hasattr(limiter._storage, 'reset'):
        storage_uri = getattr(limiter, '_storage_uri', '')
        if 'memory' in storage_uri:
            limiter._storage.reset()


@pytest.fixture
def mock_db() -> MockAsyncSession:
    """Create a fresh mock DB for each test."""
    return MockAsyncSession()


@pytest.fixture
def client(mock_db: MockAsyncSession):
    """TestClient with get_db overridden to yield the mock session."""

    async def _override_get_db():
        yield mock_db

    app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def async_client(mock_db: MockAsyncSession):
    async def _override_get_db():
        yield mock_db

    app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()
