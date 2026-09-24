"""Photos des réalisations."""
import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"


def upgrade():
    op.create_table("photos", sa.Column("id", sa.Uuid(), primary_key=True),
                    sa.Column("artisan_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
                    sa.Column("titre", sa.Text(), nullable=False), sa.Column("type", sa.Text(), nullable=False),
                    sa.Column("donnees", sa.LargeBinary(), nullable=False),
                    sa.Column("cree_le", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))


def downgrade():
    op.drop_table("photos")