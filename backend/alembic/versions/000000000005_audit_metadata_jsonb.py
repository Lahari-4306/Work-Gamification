"""Change audit_logs.metadata_json from text to jsonb

Revision ID: 000000000005
Revises: 000000000004
Create Date: 2026-12-05 00:00:00.000000

The ORM AuditLog.metadata_json column (app/models/models.py:154) is declared as
SQLAlchemy JSON, which maps to jsonb on PostgreSQL. The physical Neon column is
still text, causing asyncpg DBAPIError "expected str, got dict" when a Python
dict is bound during audit logging (registration/login).

This migration converts the column to jsonb, preserving existing values via an
explicit cast. The production audit_logs table is empty (0 rows), so the cast is
a no-op data-wise, but it is written generically to preserve any JSON-string
values that may exist.

Rollback converts jsonb back to text.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '000000000005'
down_revision = '000000000004'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        'audit_logs',
        'metadata_json',
        existing_type=sa.Text(),
        type_=postgresql.JSONB(),
        postgresql_using='metadata_json::jsonb',
        existing_nullable=True,
    )


def downgrade() -> None:
    op.alter_column(
        'audit_logs',
        'metadata_json',
        existing_type=postgresql.JSONB(),
        type_=sa.Text(),
        postgresql_using='metadata_json::text',
        existing_nullable=True,
    )
