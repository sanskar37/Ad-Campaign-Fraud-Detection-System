from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '20251003_0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('username', sa.String(length=64), nullable=False, unique=True, index=True),
        sa.Column('password_hash', sa.String(length=255), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'campaigns',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('advertiser_id', sa.String(length=64), index=True),
        sa.Column('name', sa.String(length=255), index=True),
        sa.Column('budget', sa.Integer()),
        sa.Column('targeting', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )
    op.create_index('ix_campaign_advertiser_name', 'campaigns', ['advertiser_id', 'name'])

    op.create_table(
        'events',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('campaign_id', sa.Integer(), index=True),
        sa.Column('impressions', sa.Integer()),
        sa.Column('clicks', sa.Integer()),
        sa.Column('conversions', sa.Integer()),
        sa.Column('user_ip', sa.String(length=64)),
        sa.Column('user_agent', sa.String(length=256)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'fraud_logs',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('event_id', sa.Integer(), index=True),
        sa.Column('campaign_id', sa.Integer(), index=True),
        sa.Column('probability', sa.Float()),
        sa.Column('model_version', sa.String(length=32)),
        sa.Column('baseline_score', sa.Float()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )


def downgrade():
    op.drop_table('fraud_logs')
    op.drop_table('events')
    op.drop_index('ix_campaign_advertiser_name', table_name='campaigns')
    op.drop_table('campaigns')
    op.drop_table('users')



