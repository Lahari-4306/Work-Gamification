"""Add session, raw_game_events, calculated_features, results tables

Revision ID: 000000000004
Revises: 000000000003
Create Date: 2026-12-02

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '000000000004'
down_revision = '000000000003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create session_status enum only if it does not already exist
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_status') THEN
                CREATE TYPE session_status AS ENUM ('not_started', 'in_progress', 'paused', 'completed', 'abandoned', 'incomplete');
            END IF;
        END $$;
        """
    )

    # Create result_status enum only if it does not already exist
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'result_status') THEN
                CREATE TYPE result_status AS ENUM ('draft', 'finalized');
            END IF;
        END $$;
        """
    )

    # sessions table
    op.create_table(
        'sessions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('assignment_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('participant_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('scenario_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', postgresql.ENUM(name='session_status', create_type=False), nullable=False, server_default='not_started'),
        sa.Column('client_version', sa.Text(), nullable=True),
        sa.Column('device_fingerprint_hash', sa.Text(), nullable=True),
        sa.Column('consent_version', sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(['assignment_id'], ['game_assignments.id'], name='fk_sessions_assignment_id_game_assignments', ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['participant_id'], ['users.id'], name='fk_sessions_participant_id_users', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scenario_id'], ['scenarios.id'], name='fk_sessions_scenario_id_scenarios', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name='pk_sessions'),
    )
    op.create_index('ix_sessions_assignment_id', 'sessions', ['assignment_id'], unique=False)
    op.create_index('ix_sessions_status', 'sessions', ['status'], unique=False)
    op.create_index('ix_sessions_participant_id', 'sessions', ['participant_id'], unique=False)

    # raw_game_events table
    op.create_table(
        'raw_game_events',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('event_id', sa.Text(), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('game_id', postgresql.ENUM(name='scenario_game', create_type=False), nullable=False),
        sa.Column('scenario_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('scenario_version', sa.Text(), nullable=False),
        sa.Column('event_type', sa.Text(), nullable=False),
        sa.Column('event_schema_version', sa.Text(), nullable=False),
        sa.Column('utc_timestamp', sa.DateTime(timezone=True), nullable=False),
        sa.Column('elapsed_ms', sa.BigInteger(), nullable=False),
        sa.Column('state_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('info_available_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('payload_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('received_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['sessions.id'], name='fk_raw_game_events_session_id_sessions', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scenario_id'], ['scenarios.id'], name='fk_raw_game_events_scenario_id_scenarios', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name='pk_raw_game_events'),
        sa.UniqueConstraint('event_id', name='uq_raw_game_events_event_id'),
    )
    op.create_index('ix_raw_game_events_session_id_utc_timestamp', 'raw_game_events', ['session_id', 'utc_timestamp'], unique=False)
    op.create_index('ix_raw_game_events_session_id_elapsed_ms', 'raw_game_events', ['session_id', 'elapsed_ms'], unique=False)

    # calculated_features table
    op.create_table(
        'calculated_features',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('feature_set_version', sa.Text(), nullable=False),
        sa.Column('features_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('computed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['sessions.id'], name='fk_calculated_features_session_id_sessions', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name='pk_calculated_features'),
        sa.UniqueConstraint('session_id', 'feature_set_version', name='uq_calculated_features_session_id_feature_set_version'),
    )

    # results table
    op.create_table(
        'results',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('game_id', postgresql.ENUM(name='scenario_game', create_type=False), nullable=False),
        sa.Column('scenario_version', sa.Text(), nullable=False),
        sa.Column('summary_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('status', postgresql.ENUM(name='result_status', create_type=False), nullable=False, server_default='draft'),
        sa.Column('finalized_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('finalized_by', postgresql.UUID(as_uuid=True), nullable=True),
        sa.ForeignKeyConstraint(['session_id'], ['sessions.id'], name='fk_results_session_id_sessions', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['finalized_by'], ['users.id'], name='fk_results_finalized_by_users', ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id', name='pk_results'),
        sa.UniqueConstraint('session_id', name='uq_results_session_id'),
    )


def downgrade() -> None:
    op.drop_table('results')
    op.drop_table('calculated_features')
    op.drop_index('ix_raw_game_events_session_id_elapsed_ms', table_name='raw_game_events')
    op.drop_index('ix_raw_game_events_session_id_utc_timestamp', table_name='raw_game_events')
    op.drop_table('raw_game_events')
    op.drop_index('ix_sessions_participant_id', table_name='sessions')
    op.drop_index('ix_sessions_status', table_name='sessions')
    op.drop_index('ix_sessions_assignment_id', table_name='sessions')
    op.drop_table('sessions')

    # Drop enums
    result_status_enum = sa.Enum('draft', 'finalized', name='result_status')
    result_status_enum.drop(op.get_bind(), checkfirst=True)

    session_status_enum = sa.Enum('not_started', 'in_progress', 'paused', 'completed', 'abandoned', 'incomplete', name='session_status')
    session_status_enum.drop(op.get_bind(), checkfirst=True)