"""schema initial"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
revision = '0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('nom', sa.Text(), nullable=False),
    sa.Column('email', sa.Text(), nullable=False),
    sa.Column('mdp', sa.Text(), nullable=False),
    sa.Column('sel', sa.Text(), nullable=False),
    sa.Column('role', sa.Text(), nullable=False),
    sa.Column('metier', sa.Text(), server_default='', nullable=False),
    sa.Column('ville', sa.Text(), server_default='', nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("role IN ('client', 'artisan', 'admin')", name=op.f('ck_users_role')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_users')),
    sa.UniqueConstraint('email', name=op.f('uq_users_email'))
    )
    op.create_index(op.f('ix_users_role'), 'users', ['role', 'metier'], unique=False)
    op.create_table('actions_en_attente',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('outil', sa.Text(), nullable=False),
    sa.Column('arguments', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('statut', sa.Text(), server_default='en_attente', nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('expire_le', sa.DateTime(timezone=True), nullable=False),
    sa.Column('traitee_le', sa.DateTime(timezone=True), nullable=True),
    sa.CheckConstraint("statut IN ('en_attente', 'confirmee', 'annulee', 'echouee')", name=op.f('ck_actions_en_attente_statut')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_actions_en_attente_user_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_actions_en_attente'))
    )
    op.create_index(op.f('ix_actions_en_attente_user_id'), 'actions_en_attente', ['user_id'], unique=False)
    op.create_table('demandes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('client_id', sa.Integer(), nullable=False),
    sa.Column('artisan_id', sa.Integer(), nullable=True),
    sa.Column('texte', sa.Text(), nullable=False),
    sa.Column('ville', sa.Text(), nullable=False),
    sa.Column('metier', sa.Text(), nullable=False),
    sa.Column('urgence', sa.Text(), nullable=False),
    sa.Column('statut', sa.Text(), server_default='nouvelle', nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("metier IN ('Plomberie', 'Electricité', 'Chauffage', 'Peinture', 'Menuiserie', 'Maçonnerie', 'Jardinage')", name=op.f('ck_demandes_metier')),
    sa.CheckConstraint("statut IN ('nouvelle', 'devis', 'acceptee', 'terminee')", name=op.f('ck_demandes_statut')),
    sa.CheckConstraint("urgence IN ('urgent', 'normal')", name=op.f('ck_demandes_urgence')),
    sa.ForeignKeyConstraint(['artisan_id'], ['users.id'], name=op.f('fk_demandes_artisan_id'), ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['client_id'], ['users.id'], name=op.f('fk_demandes_client_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_demandes'))
    )
    op.create_index(op.f('ix_demandes_artisan_id'), 'demandes', ['artisan_id'], unique=False)
    op.create_index(op.f('ix_demandes_client_id'), 'demandes', ['client_id'], unique=False)
    op.create_index(op.f('ix_demandes_statut'), 'demandes', ['statut', 'metier'], unique=False)
    op.create_table('sessions',
    sa.Column('jeton_hash', sa.Text(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('expire_le', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_sessions_user_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('jeton_hash', name=op.f('pk_sessions'))
    )
    op.create_index(op.f('ix_sessions_expire_le'), 'sessions', ['expire_le'], unique=False)
    op.create_index(op.f('ix_sessions_user_id'), 'sessions', ['user_id'], unique=False)
    op.create_table('avis',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('demande_id', sa.Integer(), nullable=False),
    sa.Column('note', sa.Integer(), nullable=False),
    sa.Column('commentaire', sa.Text(), server_default='', nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint('note BETWEEN 1 AND 5', name=op.f('ck_avis_note')),
    sa.ForeignKeyConstraint(['demande_id'], ['demandes.id'], name=op.f('fk_avis_demande_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_avis')),
    sa.UniqueConstraint('demande_id', name=op.f('uq_avis_demande_id'))
    )
    op.create_table('devis',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('demande_id', sa.Integer(), nullable=False),
    sa.Column('prix', sa.Numeric(precision=12, scale=2), nullable=False),
    sa.Column('detail', sa.Text(), server_default='', nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint('prix > 0', name=op.f('ck_devis_prix')),
    sa.ForeignKeyConstraint(['demande_id'], ['demandes.id'], name=op.f('fk_devis_demande_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_devis')),
    sa.UniqueConstraint('demande_id', name=op.f('uq_devis_demande_id'))
    )
    op.create_table('rendez_vous',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('demande_id', sa.Integer(), nullable=False),
    sa.Column('date', sa.DateTime(timezone=True), nullable=False),
    sa.Column('cree_le', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['demande_id'], ['demandes.id'], name=op.f('fk_rendez_vous_demande_id'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_rendez_vous')),
    sa.UniqueConstraint('demande_id', name=op.f('uq_rendez_vous_demande_id'))
    )


def downgrade():
    op.drop_table('rendez_vous')
    op.drop_table('devis')
    op.drop_table('avis')
    op.drop_index(op.f('ix_sessions_user_id'), table_name='sessions')
    op.drop_index(op.f('ix_sessions_expire_le'), table_name='sessions')
    op.drop_table('sessions')
    op.drop_index(op.f('ix_demandes_statut'), table_name='demandes')
    op.drop_index(op.f('ix_demandes_client_id'), table_name='demandes')
    op.drop_index(op.f('ix_demandes_artisan_id'), table_name='demandes')
    op.drop_table('demandes')
    op.drop_index(op.f('ix_actions_en_attente_user_id'), table_name='actions_en_attente')
    op.drop_table('actions_en_attente')
    op.drop_index(op.f('ix_users_role'), table_name='users')
    op.drop_table('users')