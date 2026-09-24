"""Profil, validation des artisans, messagerie."""
import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade():
    for nom in ("description", "telephone"):
        op.add_column("users", sa.Column(nom, sa.Text(), server_default="", nullable=False))
    op.add_column("users", sa.Column("actif", sa.Boolean(), server_default=sa.true(), nullable=False))
    qui = lambda n: sa.Column(n, sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    op.create_table("messages", sa.Column("id", sa.Integer(), primary_key=True), qui("de_id"), qui("a_id"),
                    sa.Column("texte", sa.Text(), nullable=False), sa.Column("lu", sa.Boolean(), server_default=sa.false(), nullable=False),
                    sa.Column("cree_le", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))


def downgrade():
    op.drop_table("messages")
    for nom in ("description", "telephone", "actif"):
        op.drop_column("users", nom)