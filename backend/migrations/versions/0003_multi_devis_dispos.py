"""Plusieurs devis par demande, disponibilités des artisans."""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0003"
down_revision = "0002"


def upgrade():
    op.add_column("users", sa.Column("dispos", JSONB(), server_default="[]", nullable=False))
    op.add_column("devis", sa.Column("artisan_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE")))
    op.execute("UPDATE devis SET artisan_id = d.artisan_id FROM demandes d WHERE d.id = devis.demande_id")
    op.execute("DELETE FROM devis WHERE artisan_id IS NULL")
    op.alter_column("devis", "artisan_id", nullable=False)
    op.execute("UPDATE demandes SET artisan_id = NULL WHERE statut = 'devis'")
    op.drop_constraint("uq_devis_demande_id", "devis", type_="unique")
    op.create_unique_constraint("uq_devis_demande_artisan", "devis", ["demande_id", "artisan_id"])


def downgrade():
    raise RuntimeError("Retour impossible : une demande peut avoir plusieurs devis")