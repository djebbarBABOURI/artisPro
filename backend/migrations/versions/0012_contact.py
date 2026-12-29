"""Messages à l'administrateur, avec pièces jointes."""
import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"


def upgrade():
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("nom", sa.Text(), nullable=False),
        sa.Column("email", sa.Text(), nullable=False),
        sa.Column("sujet", sa.Text(), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("reponse", sa.Text(), server_default="", nullable=False),
        sa.Column("traite", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("cree_le", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_contacts"),
    )
    op.create_table(
        "contact_pieces",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("contact_id", sa.Integer(), nullable=False),
        sa.Column("nom", sa.Text(), nullable=False),
        sa.Column("type", sa.Text(), nullable=False),
        sa.Column("donnees", sa.LargeBinary(), nullable=False),
        sa.ForeignKeyConstraint(["contact_id"], ["contacts.id"], name="fk_contact_pieces_contact_id", ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name="pk_contact_pieces"),
    )
    op.create_index("ix_contact_pieces_contact_id", "contact_pieces", ["contact_id"])


def downgrade():
    op.drop_table("contact_pieces")
    op.drop_table("contacts")