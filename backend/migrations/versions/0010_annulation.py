"""Annulation d'une demande ou d'un rendez-vous."""
import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"


def upgrade():
    op.add_column("demandes", sa.Column("motif", sa.Text(), server_default="", nullable=False))
    op.add_column("demandes", sa.Column("annulee_par", sa.Text(), server_default="", nullable=False))
    op.execute("ALTER TABLE demandes DROP CONSTRAINT ck_demandes_statut")
    op.execute("ALTER TABLE demandes ADD CONSTRAINT ck_demandes_statut "
               "CHECK (statut IN ('nouvelle', 'devis', 'acceptee', 'terminee', 'annulee'))")


def downgrade():
    raise RuntimeError("Retour impossible")