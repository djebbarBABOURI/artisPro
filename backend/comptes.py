"""Mon compte, messagerie et validation des artisans."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.exc import IntegrityError

import auth
import db

U = db.User
CHAMPS = ("id", "nom", "email", "role", "metier", "ville", "telephone", "description", "actif")


def fiche(u):
    return {k: getattr(u, k) for k in CHAMPS}


class Profil(BaseModel):
    nom: str = Field(min_length=2, max_length=60)
    email: str = Field(min_length=5, max_length=100, pattern=r"^\S+@\S+\.\S+$")
    ville: str = Field(default="", max_length=60)
    telephone: str = Field(default="", max_length=30)
    description: str = Field(default="", max_length=500)
    ancien_mdp: str = ""
    nouveau_mdp: str = Field(default="", max_length=100)


class Texte(BaseModel):
    texte: str = Field(min_length=1, max_length=1000)


def routeur(notifier):
    r = APIRouter()

    @r.get("/moi")
    def moi(u=Depends(auth.courant)):
        return fiche(u)

    @r.put("/moi")
    def modifier(p: Profil, u=Depends(auth.courant)):
        valeurs = p.model_dump(exclude={"ancien_mdp", "nouveau_mdp"})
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




    return r