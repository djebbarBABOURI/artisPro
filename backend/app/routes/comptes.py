"""Mon compte, messagerie et validation des artisans."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.exc import IntegrityError

import app.core.auth as auth
import app.services.courriel as courriel
import app.core.db as db
from app.core.metiers import METIERS
import app.routes.galerie as galerie

U, M = db.User, db.Message
CHAMPS = ("id", "nom", "email", "role", "metier", "ville", "telephone", "description", "actif", "dispos", "bloque")

def fiche(u):
    return {k: getattr(u, k) for k in CHAMPS}

class Creneau(BaseModel):
    jour: int = Field(ge=0, le=6)  # 0 = lundi
    debut: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    fin: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")

class Profil(BaseModel):
    dispos: list[Creneau] | None = None
    nom: str = Field(min_length=2, max_length=60)
    email: str = Field(min_length=5, max_length=100, pattern=r"^\S+@\S+\.\S+$")
    ville: str = Field(default="", max_length=60)
    telephone: str = Field(default="", max_length=30)
    description: str = Field(default="", max_length=500)
    ancien_mdp: str = ""
    nouveau_mdp: str = Field(default="", max_length=100)


class Texte(BaseModel):
    texte: str = Field(min_length=1, max_length=1000)

def contacts_de(s, u):
    """Client : artisans validés. Artisan : ses clients. Admin : tous."""
    ids = {
        i
        for paire in s.execute(
            select(M.de_id, M.a_id).where(
                or_(M.de_id == u.id, M.a_id == u.id)
            )
        )
        for i in paire
    }

    D = db.Demande
    # if u.role == "artisan":
    #     ids |= set(
    #         s.scalars(
    #             select(D.client_id)
    #             .outerjoin(db.Devis, db.Devis.demande_id == D.id)
    #             .where(
    #                 or_(
    #                     D.artisan_id == u.id,
    #                     db.Devis.artisan_id == u.id
    #                 )
    #             )
    #         )
    #     )

    if u.role == "artisan":
        ids |= set(
            s.scalars(
                select(D.client_id).where(D.artisan_id == u.id)
            )
        )
    regle = [U.id.in_(ids), U.role == "admin"]

    if u.role == "client":
        regle.append((U.role == "artisan") & U.actif)

    requete = select(U).where(U.id != u.id).order_by(U.nom)

    return s.scalars(
        requete if u.role == "admin" else requete.where(or_(*regle))
    ).all()

def routeur(notifier):
    r = APIRouter()

    @r.get("/moi")
    def moi(u=Depends(auth.courant)):
        return {**fiche(u), "avatar": galerie.avatars_de([u.id]).get(u.id)}

    @r.put("/moi")
    def modifier(p: Profil, u=Depends(auth.courant)):
        valeurs = p.model_dump(exclude={"ancien_mdp", "nouveau_mdp"})
        if p.dispos is None:
            del valeurs["dispos"]
        valeurs["email"] = p.email.lower()
        if valeurs["email"] != u.email and u.mdp != db.hacher(p.ancien_mdp, u.sel):
            raise HTTPException(422, "Saisissez votre mot de passe actuel pour changer d'e-mail")
        if p.nouveau_mdp:
            if len(p.nouveau_mdp) < 8 or u.mdp != db.hacher(p.ancien_mdp, u.sel):
                raise HTTPException(422, "Ancien mot de passe incorrect ou nouveau trop court (8 caractères)")
            valeurs["mdp"] = db.hacher(p.nouveau_mdp, u.sel)
        try:
            with db.session() as s, s.begin():
                s.execute(update(U).where(U.id == u.id).values(**valeurs))
        except IntegrityError:
            raise HTTPException(409, "Cet e-mail est déjà utilisé")
        return {**fiche(u), **{k: v for k, v in valeurs.items() if k != "mdp"}}


    @r.get("/contacts")
    def contacts(u=Depends(auth.courant)):
        with db.session() as s:
            non_lus = dict(
                s.execute(
                    select(M.de_id, func.count())
                    .where(M.a_id == u.id, ~M.lu)
                    .group_by(M.de_id)
                ).all()
            )

            liste = contacts_de(s, u)

            avatars = galerie.avatars_de([c.id for c in liste])
            return [{"avatar": avatars.get(c.id), "id": c.id, "nom": c.nom, "role": c.role, "non_lus": non_lus.get(c.id, 0)} for c in liste]

    def verifier(s, u, autre):
        if autre not in {c.id for c in contacts_de(s, u)}:
            raise HTTPException(403, "Contact non autorisé")

    @r.get("/messages/{autre}")
    def lire(autre: int, u=Depends(auth.courant)):
        with db.session() as s, s.begin():
            verifier(s, u, autre)

            s.execute(
                update(M)
                .where(M.de_id == autre, M.a_id == u.id)
                .values(lu=True)
            )

            fil = or_(
                (M.de_id == u.id) & (M.a_id == autre),
                (M.de_id == autre) & (M.a_id == u.id)
            )

            lignes = s.scalars(
                select(M)
                .where(fil)
                .order_by(M.id.desc())
                .limit(100)
            ).all()

            return [
                {
                    "id": m.id,
                    "moi": m.de_id == u.id,
                    "texte": m.texte,
                    "date": m.cree_le.isoformat()
                }
                for m in lignes[::-1]
            ]

    @r.post("/messages/{autre}")
    async def envoyer(autre: int, t: Texte, u=Depends(auth.courant)):
        with db.session() as s, s.begin():
            verifier(s, u, autre)
            s.add(M(de_id=u.id, a_id=autre, texte=t.texte))

        await notifier({u.id, autre})

        return {"ok": True}

    @r.get("/metiers")
    def metiers():
        return list(METIERS)

    N = db.Note
    @r.get("/notes")
    def notes(u=Depends(auth.courant)):
        with db.session() as s:
            return {n.jour.isoformat(): n.texte for n in s.scalars(select(N).where(N.user_id == u.id))}


    @r.put("/notes/{jour}")
    def noter(jour: date, t: Texte, u=Depends(auth.courant)):
        with db.session() as s, s.begin():
            s.merge(N(user_id=u.id, jour=jour, texte=t.texte))
        return {"ok": True}


    @r.delete("/notes/{jour}")
    def effacer(jour: date, u=Depends(auth.courant)):
        with db.session() as s, s.begin():
            s.execute(delete(N).where(N.user_id == u.id, N.jour == jour))
        return {"ok": True}
    def admin(u=Depends(auth.courant)):
        if u.role != "admin":
            raise HTTPException(403, "Réservé à l'administrateur")


    @r.get("/admin/artisans", dependencies=[Depends(admin)])
    def artisans():
        with db.session() as s:
            return [fiche(u) for u in s.scalars(select(U).where(U.role != "admin").order_by(U.role, U.actif, U.nom))]


    @r.post("/admin/artisans/{num}", dependencies=[Depends(admin)])
    def basculer(num: int):
        with db.session() as s, s.begin():
            s.execute(update(U).where(U.id == num, U.role != "admin", ~U.bloque).values(actif=~U.actif))
            u = s.get(U, num)
            if u and u.actif:
                courriel.envoyer(u.email, "ArtisPro : compte validé", "Votre compte est validé, vous pouvez vous connecter.")
        return {"ok": True}


    @r.post("/admin/bloquer/{num}", dependencies=[Depends(admin)])
    async def bloquer(num: int):
        with db.session() as s, s.begin():
            u = s.get(U, num)
            if not u or u.role == "admin":
                raise HTTPException(404, "Compte introuvable")
            u.bloque = not u.bloque
            u.actif = not u.bloque
            if u.bloque:  # déconnexion immédiate
                s.execute(delete(db.SessionConnexion).where(db.SessionConnexion.user_id == num))
        await notifier({num}, "maj")
        return {"ok": True}
    return r