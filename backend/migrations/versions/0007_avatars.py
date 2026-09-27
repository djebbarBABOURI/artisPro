"""Photo de profil."""
import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"


def upgrade():
    op.create_table("avatars", sa.Column("id", sa.Uuid(), primary_key=True),
                    sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
                    sa.Column("type", sa.Text(), nullable=False), sa.Column("donnees", sa.LargeBinary(), nullable=False))


def downgrade():
    op.drop_table("avatars")