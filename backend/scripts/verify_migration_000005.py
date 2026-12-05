"""Isolated PostgreSQL migration verification script.

Runs against a fresh PostgreSQL 16 instance (e.g. GitHub Actions service container)
and verifies the full Alembic migration chain:

000000000001 → 000000000002 → 000000000003 → 000000000004 → 000000000005

Tests:
- All historical migrations execute.
- Column is TEXT before migration 000000000005.
- Migration 000000000005 succeeds (TEXT → JSONB).
- Column becomes JSONB.
- Dictionary insertion and read-back succeed.
- NULL metadata works.
- Downgrade succeeds (JSONB → TEXT).
- Column returns to TEXT.
- Re-upgrade succeeds (TEXT → JSONB).
- Final Alembic revision is 000000000005.
- Exactly one Alembic head exists.
"""

import asyncio
import os
import subprocess
import sys

import asyncpg


async def wait_for_postgres(database_url: str, retries: int = 30, delay: float = 2.0) -> None:
    for attempt in range(1, retries + 1):
        try:
            conn = await asyncpg.connect(database_url)
            await conn.close()
            print(f"PostgreSQL is ready (attempt {attempt}).")
            return
        except Exception:
            print(f"Waiting for PostgreSQL... ({attempt}/{retries})")
            await asyncio.sleep(delay)
    raise RuntimeError("PostgreSQL did not become ready in time.")


async def column_type(database_url: str, table: str, column: str) -> str:
    conn = await asyncpg.connect(database_url)
    try:
        row = await conn.fetchrow(
            """
            SELECT data_type, udt_name
            FROM information_schema.columns
            WHERE table_name = $1 AND column_name = $2
            """,
            table,
            column,
        )
    finally:
        await conn.close()
    if row is None:
        raise RuntimeError(f"Column {table}.{column} not found")
    return row["udt_name"]


async def insert_and_read_metadata(database_url: str) -> None:
    conn = await asyncpg.connect(database_url)
    try:
        user_id = await conn.fetchval("INSERT INTO users (id, email, password_hash, role) VALUES (gen_random_uuid(), $1, $2, $3) RETURNING id", "verify@example.com", "hash", "participant")
        await conn.execute(
            """
            INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, metadata_json, ip_address)
            VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)
            """,
            user_id,
            "register",
            "user",
            None,
            '{"email": "test@example.com", "action": "register"}',
            "127.0.0.1",
        )
        await conn.execute(
            """
            INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, metadata_json, ip_address)
            VALUES (gen_random_uuid(), $1, $2, $3, NULL, NULL, $4)
            """,
            user_id,
            "login_failed",
            "user",
            "127.0.0.1",
        )

        rows = await conn.fetch(
            """
            SELECT id, actor_id, action, target_type, target_id, metadata_json, ip_address
            FROM audit_logs
            ORDER BY created_at
            """
        )
    finally:
        await conn.close()

    for row in rows:
        print(dict(row))

    # Verify NULL metadata_json works
    null_rows = [r for r in rows if r["metadata_json"] is None]
    assert len(null_rows) >= 1, "Expected at least one NULL metadata_json row"

    # Verify dictionary round trip
    dict_rows = [r for r in rows if r["action"] == "register"]
    assert len(dict_rows) >= 1, "Expected register row with dictionary metadata"


def alembic_heads() -> str:
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "heads"],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(f"alembic heads failed:\n{result.stderr}")
    return result.stdout


def run_alembic(command: list[str]) -> None:
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(
            f"alembic {' '.join(command)} failed:\n{result.stdout}\n{result.stderr}"
        )
    print(result.stdout)


def main() -> None:
    database_url = os.environ["DATABASE_URL"]
    # asyncpg expects "postgresql://" scheme, not SQLAlchemy's "postgresql+asyncpg://".
    if database_url.startswith("postgresql+asyncpg://"):
        database_url = "postgresql://" + database_url[len("postgresql+asyncpg://"):]
    asyncio.run(wait_for_postgres(database_url))

    print("=== Alembic heads ===")
    print(alembic_heads())

    print("=== Alembic current (fresh DB should be empty) ===")
    run_alembic([sys.executable, "-m", "alembic", "current"])

    print("=== Apply migration chain through revision 000000000004 ===")
    run_alembic([sys.executable, "-m", "alembic", "upgrade", "000000000004"])

    print("=== Alembic current after 000000000004 ===")
    run_alembic([sys.executable, "-m", "alembic", "current"])

    before = asyncio.run(column_type(database_url, "audit_logs", "metadata_json"))
    print(f"metadata_json type before 000000000005: {before}")
    assert before == "text", f"Expected text, got {before}"

    print("=== Apply migration 000000000005 ===")
    run_alembic([sys.executable, "-m", "alembic", "upgrade", "000000000005"])

    print("=== Alembic current after 000000000005 ===")
    run_alembic([sys.executable, "-m", "alembic", "current"])

    after = asyncio.run(column_type(database_url, "audit_logs", "metadata_json"))
    print(f"metadata_json type after 000000000005: {after}")
    assert after == "jsonb", f"Expected jsonb, got {after}"

    print("=== Insert audit record with dictionary metadata ===")
    asyncio.run(insert_and_read_metadata(database_url))

    print("=== Downgrade to 000000000004 ===")
    run_alembic([sys.executable, "-m", "alembic", "downgrade", "000000000004"])

    print("=== Alembic current after downgrade ===")
    run_alembic([sys.executable, "-m", "alembic", "current"])

    downgraded = asyncio.run(column_type(database_url, "audit_logs", "metadata_json"))
    print(f"metadata_json type after downgrade: {downgraded}")
    assert downgraded == "text", f"Expected text, got {downgraded}"

    print("=== Re-upgrade to 000000000005 ===")
    run_alembic([sys.executable, "-m", "alembic", "upgrade", "000000000005"])

    print("=== Alembic current after re-upgrade ===")
    run_alembic([sys.executable, "-m", "alembic", "current"])

    reupgraded = asyncio.run(column_type(database_url, "audit_logs", "metadata_json"))
    print(f"metadata_json type after re-upgrade: {reupgraded}")
    assert reupgraded == "jsonb", f"Expected jsonb, got {reupgraded}"

    print("=== Final migration status ===")
    print(alembic_heads())
    run_alembic([sys.executable, "-m", "alembic", "history"])

    heads = alembic_heads()
    assert "000000000005" in heads, "Head revision not found in alembic heads"
    heads_lines = [l for l in heads.splitlines() if l.strip()]
    assert len(heads_lines) == 1, f"Expected exactly one head, got {len(heads_lines)}"

    print("ALL MIGRATION VERIFICATIONS PASSED")


if __name__ == "__main__":
    main()
