"""Sessions par jeton Bearer, valables 24 heures."""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, Header, HTTPException
from sqlalchemy import delete, func, select

import app.core.db as db

DUREE = timedelta(hours=24)


def empreinte(jeton: str) -> str:
    return hashlib.sha256(jeton.encode()).hexdigest()


def ouvrir(user: db.User) -> dict:
    jeton = secrets.token_urlsafe(32)
    with db.session() as s, s.begin():
        s.execute(delete(db.SessionConnexion).where(db.SessionConnexion.expire_le <= func.now()))
        s.add(db.SessionConnexion(jeton_hash=empreinte(jeton), user_id=user.id,
                                  expire_le=datetime.now(timezone.utc) + DUREE))
    return {"token": jeton, "user": {k: getattr(user, k) for k in ("id", "nom", "role", "metier", "ville")}}


def par_token(jeton: str) -> db.User | None:
    with db.session() as s:
        return s.scalar(select(db.User).join(db.SessionConnexion, db.SessionConnexion.user_id == db.User.id)
                        .where(db.SessionConnexion.jeton_hash == empreinte(jeton),
                               db.SessionConnexion.expire_le > func.now()))


def jeton(authorization: str = Header("")) -> str:
    return authorization.removeprefix("Bearer ")


def courant(j: str = Depends(jeton)) -> db.User:
    user = par_token(j)
    if not user:
        raise HTTPException(401, "Connectez-vous")
    return user


def client_connecte(u: db.User = Depends(courant)) -> db.User:
    if u.role != "client":
        raise HTTPException(403, "Assistant réservé aux clients")
    return u