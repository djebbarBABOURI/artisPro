"""Jetons de mot de passe oublié."""
import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"


def upgrade():
    op.create_table("reinitialisations", sa.Column("jeton_hash", sa.Text(), primary_key=True),
                    sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
                    sa.Column("expire_le", sa.DateTime(timezone=True), nullable=False))


def downgrade():
    op.drop_table("reinitialisations")