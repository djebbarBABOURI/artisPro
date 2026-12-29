"""Notifications enregistrées en base : création après chaque action, lecture par leur destinataire."""
from fastapi import APIRouter, Depends
from sqlalchemy import select, update

import app.core.auth as auth
import app.core.db as db

N = db.Notification
router = APIRouter()


def creer(num, action):
    """Une ligne par destinataire. `action` est celle de l'URL, ou « nouvelle »."""
    D, U, V = db.Demande, db.User, db.Devis
    with db.session() as s, s.begin():
        d = s.get(D, num)
        if not d:
            return
        metier = set(s.scalars(select(U.id).where(U.role == "artisan", U.metier == d.metier, U.actif)))
        repondu = set(s.scalars(select(V.artisan_id).join(U, U.id == V.artisan_id)
                                .where(V.demande_id == num, U.actif)))
        envois = {}  # destinataire : genre
        if action == "nouvelle":
            admins = s.scalars(select(U.id).where(U.role == "admin"))
            envois = dict.fromkeys(metier | set(admins), "nouvelle")
        elif action == "devis":
            envois = {d.client_id: "devis"}
        elif action == "modifier":
            envois = {d.client_id: "devis_modifie"}
        elif action == "retirer":
            envois = {d.client_id: "devis_retire"}
        elif action == "accepter":
            envois = dict.fromkeys(metier | repondu, "prise")
            envois[d.artisan_id] = "acceptee"
        elif action == "terminer":
            envois = {d.client_id: "terminee"}
        elif action == "avis":
            envois = {d.artisan_id: "avis"}
        elif action == "annuler" and d.annulee_par == "artisan":
            envois = dict.fromkeys(metier, "rouverte")
            envois[d.client_id] = "annulee_artisan"
        elif action == "annuler":
            envois = dict.fromkeys(repondu, "annulee_client")
        s.add_all(N(user_id=qui, demande_id=num, genre=genre) for qui, genre in envois.items() if qui)


@router.get("/notifications")
def lister(u=Depends(auth.courant)):
    requete = (select(N.id, N.genre, N.lu, N.cree_le, db.Demande.metier, db.Demande.texte, db.Avis.note)
               .join(db.Demande, db.Demande.id == N.demande_id)
               .outerjoin(db.Avis, db.Avis.demande_id == N.demande_id)
               .where(N.user_id == u.id)
               .order_by(N.id.desc()).limit(50))
    with db.session() as s:
        return [dict(r) for r in s.execute(requete).mappings()]


@router.post("/notifications/lues")
def tout_lire(u=Depends(auth.courant)):
    with db.session() as s, s.begin():
        s.execute(update(N).where(N.user_id == u.id, ~N.lu).values(lu=True))
    return {"ok": True}