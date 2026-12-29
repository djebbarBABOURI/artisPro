"""Contacter l'administrateur (compte bloqué)."""
import base64
import binascii
import secrets
import time
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select

import app.core.auth as auth
import app.core.config as config
import app.services.courriel as courriel
import app.core.db as db
import app.routes.galerie as galerie

C, P = db.Contact, db.ContactPiece
MAX_OCTETS = 2 * 1024 * 1024
MAX_PIECES = 3
envois: dict[str, list[float]] = {}  # en mémoire, comme la limite de connexion
router = APIRouter()


class Piece(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    contenu: str = Field(max_length=MAX_OCTETS * 4 // 3 + 4)  # base64


class Message(BaseModel):
    nom: str = Field(min_length=2, max_length=60)
    email: str = Field(max_length=100, pattern=r"^\S+@\S+\.\S+$")
    sujet: str = Field(min_length=2, max_length=120)
    message: str = Field(min_length=10, max_length=2000)
    pieces: list[Piece] = Field(default=[], max_length=MAX_PIECES)


class Reponse(BaseModel):
    texte: str = Field(min_length=2, max_length=2000)


class Code(BaseModel):
    code: str = Field(min_length=8, max_length=40)


def lire_piece(p: Piece):
    try:
        donnees = base64.b64decode(p.contenu, validate=True)
    except binascii.Error:
        raise HTTPException(422, "Pièce jointe illisible")
    if len(donnees) > MAX_OCTETS:
        raise HTTPException(413, "Fichier trop lourd (2 Mo maximum)")
    # le type vient du contenu, jamais du nom du fichier
    genre = "application/pdf" if donnees.startswith(b"%PDF-") else galerie.type_image(donnees)
    if not genre:
        raise HTTPException(415, "Joignez une image JPEG, PNG, WebP ou un PDF")
    return P(nom=p.nom, type=genre, donnees=donnees)


def admin(u=Depends(auth.courant)):
    if u.role != "admin":
        raise HTTPException(403, "Réservé à l'administrateur")


@router.post("/contact")
def envoyer(m: Message, request: Request):
    cle = request.client.host if request.client else "?"
    recents = [t for t in envois.get(cle, []) if time.monotonic() - t < 3600]
    if len(recents) >= 5:
        raise HTTPException(429, "Trop de messages. Réessayez dans une heure.")
    pieces = [lire_piece(p) for p in m.pieces]
    code = secrets.token_urlsafe(9)  # remis une seule fois : seule son empreinte est gardée
    with db.session() as s, s.begin():
        c = C(nom=m.nom.strip(), email=m.email.strip().lower(), sujet=m.sujet.strip(), message=m.message.strip(),
              code_hash=auth.empreinte(code))
        s.add(c)
        s.flush()
        for p in pieces:
            p.contact_id = c.id
        s.add_all(pieces)
        num = c.id
        admins = list(s.scalars(select(db.User.email).where(db.User.role == "admin")))
    envois[cle] = recents + [time.monotonic()]
    for email in admins:  # ignoré si aucun SMTP n'est configuré
        courriel.envoyer(email, f"ArtisPro : nouveau message n° {num}", f"Un message vous attend dans Support.\n\n{config.APP_URL}/app")
    return {"numero": num, "code": code}


@router.post("/contact/suivi")
def suivre(c: Code):
    with db.session() as s:
        m = s.scalar(select(C).where(C.code_hash == auth.empreinte(c.code.strip())))
        if not m:
            raise HTTPException(404, "Code de suivi introuvable")
        return {"sujet": m.sujet, "message": m.message, "reponse": m.reponse}


@router.get("/admin/contacts", dependencies=[Depends(admin)])
def lister():
    with db.session() as s:
        pieces = {}
        for i, contact, nom in s.execute(select(P.id, P.contact_id, P.nom).order_by(P.id)):
            pieces.setdefault(contact, []).append({"id": i, "nom": nom})
        comptes = {u.email: u for u in s.scalars(select(db.User).where(db.User.email.in_(select(C.email))))}
        return [{"id": c.id, "nom": c.nom, "email": c.email, "sujet": c.sujet, "message": c.message,
                 "reponse": c.reponse, "traite": c.traite, "date": c.cree_le, "pieces": pieces.get(c.id, []),
                 "compte": comptes[c.email].id if c.email in comptes else None,
                 "bloque": c.email in comptes and comptes[c.email].bloque}
                for c in s.scalars(select(C).order_by(C.traite, C.id.desc()).limit(200))]


@router.get("/admin/contacts/{num}/pieces/{piece}", dependencies=[Depends(admin)])
def telecharger(num: int, piece: int):
    with db.session() as s:
        p = s.scalar(select(P).where(P.id == piece, P.contact_id == num))
    if not p:
        raise HTTPException(404, "Fichier introuvable")
    return Response(p.donnees, media_type=p.type, headers={
        "Content-Disposition": f"attachment; filename*=UTF-8''{quote(p.nom)}", "X-Content-Type-Options": "nosniff"})


@router.post("/admin/contacts/{num}/repondre", dependencies=[Depends(admin)])
def repondre(num: int, r: Reponse):
    with db.session() as s, s.begin():
        c = s.get(C, num)
        if not c:
            raise HTTPException(404, "Message introuvable")
        c.reponse, c.traite = r.texte.strip(), True
        # lue avec le code de suivi ; l'e-mail ne part que si un SMTP est configuré
        courriel.envoyer(c.email, f"ArtisPro : {c.sujet}".replace("\r", " ").replace("\n", " "), c.reponse)
    return {"ok": True}


@router.post("/admin/contacts/{num}/traite", dependencies=[Depends(admin)])
def basculer_traite(num: int):
    with db.session() as s, s.begin():
        c = s.get(C, num)
        if not c:
            raise HTTPException(404, "Message introuvable")
        c.traite = not c.traite
    return {"ok": True}