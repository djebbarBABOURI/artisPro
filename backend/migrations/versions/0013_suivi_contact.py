"""Code de suivi : lire la réponse de l'administrateur sans e-mail."""
import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"


def upgrade():
    op.add_column("contacts", sa.Column("code_hash", sa.Text(), server_default="", nullable=False))


def downgrade():
    op.drop_column("contacts", "code_hash")