from contextlib import asynccontextmanager
from datetime import datetime
from decimal import Decimal
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError

import auth
import comptes
import time
import config
import db

ORIGINES = ["http://localhost:5173", "http://127.0.0.1:5173"]
sockets: dict[WebSocket, int] = {}
echecs: dict[str, list[float]] = {}  # en mémoire : suffisant pour un seul processus


@asynccontextmanager
async def lifespan(app):
    with db.moteur().connect() as con:  # échec immédiat et lisible si la base est inaccessible
        con.execute(text("SELECT 1 FROM users LIMIT 1"))
    yield

app = FastAPI(title="ArtisPro", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINES, allow_methods=["*"], allow_headers=["*"])

async def notifier(ids, genre="message"):
    for ws, qui in list(sockets.items()):
        if qui in ids:
            try:
                await ws.send_json({"type": genre})
            except Exception:
                sockets.pop(ws, None)

class Connexion(BaseModel):
    email: str
    mdp: str = Field(min_length=8, max_length=100)


class Inscription(Connexion):
    nom: str = Field(min_length=2, max_length=60)
    role: Literal["client", "artisan"]
    metier: str = ""
    ville: str = ""




@app.post("/inscription")
def inscription(i: Inscription):
    try:
        with db.session() as s, s.begin():
            u = db.nouvel_utilisateur(i.nom, i.email, i.mdp, i.role, i.metier, i.ville)
            s.add(u)
    except IntegrityError:
        raise HTTPException(409, "Cet e-mail est déjà utilisé")
    return connexion(i)


@app.post("/connexion")
def connexion(c: Connexion):
    cle = c.email.lower()
    recents = [t for t in echecs.get(cle, []) if time.monotonic() - t < 900]
    if len(recents) >= 5:
        raise HTTPException(429, "Trop de tentatives. Réessayez dans 15 minutes.")
    with db.session() as s:
        u = s.scalar(select(db.User).where(db.User.email == c.email.lower()))
    if not u or u.mdp != db.hacher(c.mdp, u.sel):
        echecs[cle] = recents + [time.monotonic()]
        raise HTTPException(401, "E-mail ou mot de passe incorrect")
    echecs.pop(cle, None)
    return auth.ouvrir(u)

app.include_router(comptes.routeur(notifier))
@app.websocket("/ws")
async def ws_app(ws: WebSocket, token: str = ""):
    origine = ws.headers.get("origin")
    u = auth.par_token(token)

    if (origine and origine not in ORIGINES) or not u:
        return await ws.close(code=1008)

    await ws.accept()
    sockets[ws] = u.id

    try:
        while True:
            texte = str((await ws.receive_json()).get("texte", ""))[:1000]
            pass  # diagnostic ajouté avec le module ML

    except WebSocketDisconnect:
        pass

    finally:
        sockets.pop(ws, None)