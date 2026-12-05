import os
import sys
from logging.config import fileConfig
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config
from alembic import context

sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from app.core.config import settings
from app.database.base import Base
from app import models  # noqa: F401  register all model classes with Base.metadata

# Normalize the DATABASE_URL at the Alembic engine boundary so the
# postgresql+asyncpg dialect is always used for async migrations,
# regardless of the driver scheme in the production DATABASE_URL secret.
_database_url = str(settings.DATABASE_URL)
if _database_url.startswith(("postgresql+psycopg://", "postgresql+psycopg2://", "postgresql://", "postgres://")):
    scheme_end = _database_url.index("://") + len("://")
    _database_url = "postgresql+asyncpg://" + _database_url[scheme_end:]
# asyncpg does not accept sslmode or channel_binding query params; SSL is handled via connect_args ssl_context.
if "sslmode=" in _database_url or "channel_binding=" in _database_url:
    parts = _database_url.split("?")
    base = parts[0]
    params = [p for p in parts[1].split("&") if not p.startswith(("sslmode=", "channel_binding="))] if len(parts) > 1 else []
    _database_url = base + ("?" + "&".join(params) if params else "")

config = context.config
config.set_main_option("sqlalchemy.url", _database_url)

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    # Ensure ssl context for async migrations.
    # SSL is required by default (production Neon). Set DISABLE_DATABASE_SSL=true
    # to connect to a local/CI PostgreSQL instance without SSL.
    import ssl
    import os
    ssl_disabled = os.environ.get("DISABLE_DATABASE_SSL", "false").lower() == "true"
    ssl_context = None
    if not ssl_disabled:
        ssl_context = ssl.create_default_context()
        ssl_context.check_hostname = True
        ssl_context.verify_mode = ssl.CERT_REQUIRED

    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        connect_args={"ssl": ssl_context} if ssl_context else {},
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    import asyncio
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()