"""Add user, consent, scenario, assignment, audit_log tables

Revision ID: 000000000002
Revises: 000000000001
Create Date: 2026-12-02 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '000000000002'
down_revision = '000000000001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create user_role enum only if it does not already exist
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
                CREATE TYPE user_role AS ENUM ('participant', 'administrator');
            END IF;
        END $$;
        """
    )

    # Create scenario_game enum only if it does not already exist
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'scenario_game') THEN
                CREATE TYPE scenario_game AS ENUM ('grocery', 'watch');
            END IF;
        END $$;
        """
    )

    # Create assignment_status enum only if it does not already exist
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status') THEN
                CREATE TYPE assignment_status AS ENUM ('assigned', 'in_progress', 'completed', 'expired');
            END IF;
        END $$;
        """
    )

    # users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('email', sa.Text(), nullable=False),
        sa.Column('password_hash', sa.Text(), nullable=False),
        sa.Column('role', postgresql.ENUM(name='user_role', create_type=False), nullable=False, server_default='participant'),
        sa.Column('full_name', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('last_login_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('must_change_password', sa.Boolean(), nullable=False, server_default='false'),
        sa.PrimaryKeyConstraint('id', name='pk_users'),
        sa.UniqueConstraint('email', name='uq_users_email'),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=False)

    # consents table
    op.create_table(
        'consents',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('version', sa.Text(), nullable=False),
        sa.Column('accepted_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='fk_consents_user_id_users', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name='pk_consents'),
        sa.UniqueConstraint('user_id', name='uq_consents_user_id'),
    )

    # scenarios table
    op.create_table(
        'scenarios',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('game_id', postgresql.ENUM(name='scenario_game', create_type=False), nullable=False),
        sa.Column('version', sa.Text(), nullable=False),
        sa.Column('name', sa.Text(), nullable=False),
        sa.Column('definition_json', sa.Text(), nullable=False),
        sa.Column('scoring_rules_json', sa.Text(), nullable=False),
        sa.Column('created_by', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], name='fk_scenarios_created_by_users', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name='pk_scenarios'),
        sa.UniqueConstraint('game_id', 'version', name='uq_scenarios_game_id_version'),
    )

    # game_assignments table
    op.create_table(
        'game_assignments',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('participant_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('scenario_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('assigned_by', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('due_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', postgresql.ENUM(name='assignment_status', create_type=False), nullable=False, server_default='assigned'),
        sa.ForeignKeyConstraint(['assigned_by'], ['users.id'], name='fk_game_assignments_assigned_by_users', ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['participant_id'], ['users.id'], name='fk_game_assignments_participant_id_users', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scenario_id'], ['scenarios.id'], name='fk_game_assignments_scenario_id_scenarios', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name='pk_game_assignments'),
    )
    op.create_index('ix_game_assignments_participant_id_status', 'game_assignments', ['participant_id', 'status'], unique=False)
    op.create_index('ix_game_assignments_scenario_id', 'game_assignments', ['scenario_id'], unique=False)

    # audit_logs table
    op.create_table(
        'audit_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('actor_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('action', sa.Text(), nullable=False),
        sa.Column('target_type', sa.Text(), nullable=False),
        sa.Column('target_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('metadata_json', sa.Text(), nullable=True),
        sa.Column('ip_address', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['actor_id'], ['users.id'], name='fk_audit_logs_actor_id_users', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name='pk_audit_logs'),
    )
    op.create_index('ix_audit_logs_actor_id_created_at', 'audit_logs', ['actor_id', 'created_at'], unique=False)
    op.create_index('ix_audit_logs_target_type_target_id', 'audit_logs', ['target_type', 'target_id'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_audit_logs_target_type_target_id', table_name='audit_logs')
    op.drop_index('ix_audit_logs_actor_id_created_at', table_name='audit_logs')
    op.drop_table('audit_logs')

    op.drop_index('ix_game_assignments_scenario_id', table_name='game_assignments')
    op.drop_index('ix_game_assignments_participant_id_status', table_name='game_assignments')
    op.drop_table('game_assignments')

    op.drop_table('scenarios')

    op.drop_table('consents')

    op.drop_index('ix_users_email', table_name='users')
    op.drop_table('users')

    # Drop enums
    assignment_status_enum = sa.Enum('assigned', 'in_progress', 'completed', 'expired', name='assignment_status')
    assignment_status_enum.drop(op.get_bind(), checkfirst=True)

    scenario_game_enum = sa.Enum('grocery', 'watch', name='scenario_game')
    scenario_game_enum.drop(op.get_bind(), checkfirst=True)

    user_role_enum = sa.Enum('participant', 'administrator', name='user_role')
    user_role_enum.drop(op.get_bind(), checkfirst=True)