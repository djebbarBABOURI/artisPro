"""Retour aux 7 métiers fixes."""
from alembic import op

revision = "0009"
down_revision = "0008"


def upgrade():
    op.drop_table("metiers")
    noms = ", ".join(f"'{n}'" for n in ("Plomberie", "Electricité", "Chauffage", "Peinture", "Menuiserie", "Maçonnerie", "Jardinage"))
    # NOT VALID : les anciennes lignes ne bloquent pas la mise à jour de la base
    op.execute(f"ALTER TABLE demandes ADD CONSTRAINT ck_demandes_metier CHECK (metier IN ({noms})) NOT VALID")


def downgrade():
    raise RuntimeError("Retour impossible")