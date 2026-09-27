"""Métiers gérés par l'admin, notes du calendrier."""
import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"


def upgrade():
    t = op.create_table("metiers", sa.Column("nom", sa.Text(), primary_key=True))
    op.bulk_insert(t, [{"nom": n} for n in ("Plomberie", "Electricité", "Chauffage", "Peinture", "Menuiserie", "Maçonnerie", "Jardinage")])
    for c in sa.inspect(op.get_bind()).get_check_constraints("demandes"):
        if "metier" in c["name"]:
            op.execute(f'ALTER TABLE demandes DROP CONSTRAINT "{c["name"]}"')
    op.create_table("notes", sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
                    sa.Column("jour", sa.Date(), primary_key=True), sa.Column("texte", sa.Text(), nullable=False))


def downgrade():
    op.drop_table("notes")
    op.drop_table("metiers")