"""Modèles SQLAlchemy 2 (PostgreSQL). Le schéma est créé par Alembic (dossier migrations)."""
import hashlib
import secrets
import uuid
from datetime import date, datetime
from decimal import Decimal
from functools import lru_cache

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, MetaData, Numeric, Text, UniqueConstraint, create_engine, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

import app.core.config as config
from app.core.metiers import METIERS

ROLES = ("client", "artisan", "admin")
URGENCES = ("urgent", "normal")
STATUTS = ("nouvelle", "devis", "acceptee", "terminee", "annulee")
STATUTS_ACTION = ("en_attente", "confirmee", "annulee", "echouee")


def parmi(colonne, valeurs):
    liste = ", ".join(f"'{v}'" for v in valeurs)
    return CheckConstraint(f"{colonne} IN ({liste})", name=colonne)


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention={
        "pk": "pk_%(table_name)s", "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ix": "ix_%(table_name)s_%(column_0_name)s", "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s"})
    type_annotation_map = {str: Text, datetime: DateTime(timezone=True)}


def cree_le():
    return mapped_column(server_default=func.now())

 
class Photo(Base):
    __tablename__ = "photos"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    artisan_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    titre: Mapped[str]
    type: Mapped[str]
    donnees: Mapped[bytes] = mapped_column(deferred=True)
    cree_le: Mapped[datetime] = cree_le()


class User(Base):
    __tablename__ = "users"
    __table_args__ = (parmi("role", ROLES), Index(None, "role", "metier"))
    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    mdp: Mapped[str]
    sel: Mapped[str]
    role: Mapped[str]
    metier: Mapped[str] = mapped_column(server_default="")
    ville: Mapped[str] = mapped_column(server_default="")
    cree_le: Mapped[datetime] = cree_le()
    description: Mapped[str] = mapped_column(server_default="")
    telephone: Mapped[str] = mapped_column(server_default="")
    actif: Mapped[bool] = mapped_column(server_default="true")
    bloque: Mapped[bool] = mapped_column(server_default="false")
    dispos: Mapped[list] = mapped_column(JSONB, server_default="[]")

class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    de_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    a_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    texte: Mapped[str]
    lu: Mapped[bool] = mapped_column(server_default="false")
    cree_le: Mapped[datetime] = cree_le()


class Avatar(Base):
    __tablename__ = "avatars"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    type: Mapped[str]
    donnees: Mapped[bytes] = mapped_column(deferred=True)

class Note(Base):
    __tablename__ = "notes"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    jour: Mapped[date] = mapped_column(primary_key=True)
    texte: Mapped[str]
class SessionConnexion(Base):
    __tablename__ = "sessions"
    jeton_hash: Mapped[str] = mapped_column(primary_key=True)  # le jeton lui-même n'est pas stocké
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    cree_le: Mapped[datetime] = cree_le()
    expire_le: Mapped[datetime] = mapped_column(index=True)

class Reinitialisation(Base):
    __tablename__ = "reinitialisations"
    jeton_hash: Mapped[str] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expire_le: Mapped[datetime]

class Demande(Base):
    __tablename__ = "demandes"
    __table_args__ = (parmi("statut", STATUTS), parmi("urgence", URGENCES), parmi("metier", METIERS), 
                      Index(None, "statut", "metier"))
    id: Mapped[int] = mapped_column(primary_key=True)
    client_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    artisan_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    texte: Mapped[str]
    ville: Mapped[str]
    metier: Mapped[str]
    urgence: Mapped[str]
    statut: Mapped[str] = mapped_column(server_default="nouvelle")
    motif: Mapped[str] = mapped_column(server_default="")
    annulee_par: Mapped[str] = mapped_column(server_default="") 
    cree_le: Mapped[datetime] = cree_le()


def vers_demande():
    """Au plus un devis, un rendez-vous et un avis par demande (unique)."""
    return mapped_column(ForeignKey("demandes.id", ondelete="CASCADE"), unique=True)

class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    demande_id: Mapped[int] = mapped_column(ForeignKey("demandes.id", ondelete="CASCADE"))
    genre: Mapped[str]
    lu: Mapped[bool] = mapped_column(server_default="false")
    cree_le: Mapped[datetime] = cree_le()


class Contact(Base):
    __tablename__ = "contacts"
    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str]
    email: Mapped[str]
    sujet: Mapped[str]
    message: Mapped[str]
    reponse: Mapped[str] = mapped_column(server_default="")
    code_hash: Mapped[str] = mapped_column(server_default="")
    traite: Mapped[bool] = mapped_column(server_default="false")
    cree_le: Mapped[datetime] = cree_le()

class ContactPiece(Base):
    __tablename__ = "contact_pieces"
    id: Mapped[int] = mapped_column(primary_key=True)
    contact_id: Mapped[int] = mapped_column(ForeignKey("contacts.id", ondelete="CASCADE"), index=True)
    nom: Mapped[str]
    type: Mapped[str]
    donnees: Mapped[bytes]

class Devis(Base):
    __tablename__ = "devis"
    __table_args__ = (CheckConstraint("prix > 0", name="prix"),
                      UniqueConstraint("demande_id", "artisan_id", name="uq_devis_demande_artisan"))
    id: Mapped[int] = mapped_column(primary_key=True)
    demande_id: Mapped[int] = mapped_column(ForeignKey("demandes.id", ondelete="CASCADE"))
    artisan_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    prix: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    detail: Mapped[str] = mapped_column(server_default="")
    cree_le: Mapped[datetime] = cree_le()


class RendezVous(Base):
    __tablename__ = "rendez_vous"
    id: Mapped[int] = mapped_column(primary_key=True)
    demande_id: Mapped[int] = vers_demande()
    date: Mapped[datetime]
    cree_le: Mapped[datetime] = cree_le()


class Avis(Base):
    __tablename__ = "avis"
    __table_args__ = (CheckConstraint("note BETWEEN 1 AND 5", name="note"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    demande_id: Mapped[int] = vers_demande()
    note: Mapped[int]
    commentaire: Mapped[str] = mapped_column(server_default="")
    cree_le: Mapped[datetime] = cree_le()


class Action(Base):
    """Appel d'outil proposé par l'assistant, exécuté seulement après confirmation."""
    __tablename__ = "actions_en_attente"
    __table_args__ = (parmi("statut", STATUTS_ACTION),)
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    outil: Mapped[str]
    arguments: Mapped[dict] = mapped_column(JSONB)
    statut: Mapped[str] = mapped_column(server_default="en_attente")
    cree_le: Mapped[datetime] = cree_le()
    expire_le: Mapped[datetime]
    traitee_le: Mapped[datetime | None]


@lru_cache
def moteur():
    if not config.DATABASE_URL:
        raise RuntimeError("DATABASE_URL manquante : copiez backend/.env.example en backend/.env")
    return create_engine(config.DATABASE_URL, pool_pre_ping=True)


def session() -> Session:
    return Session(moteur(), expire_on_commit=False)


def hacher(mdp, sel):
    return hashlib.pbkdf2_hmac("sha256", mdp.encode(), sel.encode(), 200_000).hex()


def nouvel_utilisateur(nom, email, mdp, role, metier="", ville="") -> User:
    sel = secrets.token_hex(16)
    return User(nom=nom, email=email.lower(), mdp=hacher(mdp, sel), sel=sel, role=role, metier=metier, ville=ville)
