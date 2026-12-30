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

import app.core.auth as auth
import app.chat.chat as chat
import app.routes.comptes as comptes
import app.routes.contact as contact
import app.routes.galerie as galerie
import app.chat.regles as regles
import time
import app.core.config as config
import app.core.db as db
import app.services.services as services
import app.services.courriel as courriel
import app.routes.notifications as notifications
from ml.ml import diagnostiquer
from app.core.metiers import METIERS as LISTE_METIERS
import app.routes.aide as aide

ORIGINES = ["http://localhost:5173", "http://127.0.0.1:5173"]
sockets: dict[WebSocket, int] = {}
echecs: dict[str, list[float]] = {}  # en mémoire : suffisant pour un seul processus
METIERS = Literal[LISTE_METIERS]

@asynccontextmanager
async def lifespan(app):
    with db.moteur().connect() as con:  # échec immédiat et lisible si la base est inaccessible
        con.execute(text("SELECT 1 FROM users LIMIT 1"))
    yield

app = FastAPI(title="ArtisPro", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINES,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(chat.routeur(ORIGINES))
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

class Demande(BaseModel):
    texte: str = Field(min_length=8, max_length=1000)
    ville: str = Field(min_length=2, max_length=60)
    metier: METIERS

class Action(BaseModel):
    prix: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    detail: str = Field(default="", max_length=500)
    rdv: str = Field(default="", max_length=30)
    devis_id: int | None = None
    note: int | None = Field(default=None, ge=1, le=5)
    avis: str = Field(default="", max_length=500)
    motif: str = Field(default="", max_length=300)


async def signaler():
    """Prévient les pages ouvertes ; chacune recharge seulement ce qu'elle a le droit de voir."""
    for ws in list(sockets):
        try:
            await ws.send_json({"type": "maj"})
        except Exception:
            sockets.pop(ws, None)



@app.post("/inscription")
def inscription(i: Inscription):
    try:
        with db.session() as s, s.begin():
            u = db.nouvel_utilisateur(i.nom, i.email, i.mdp, i.role, i.metier, i.ville)
            u.actif = False  # chaque nouveau compte attend la validation de l'admin
            s.add(u)
    except IntegrityError:
        raise HTTPException(409, "Cet e-mail est déjà utilisé")
    return {"attente": True}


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
    if u.bloque:
        raise HTTPException(403, "Votre compte est bloqué. Contactez l'administrateur.")
    if not u.actif:
        raise HTTPException(403, "Votre compte attend la validation de l'administrateur.")
    return auth.ouvrir(u)

@app.get("/demandes")
def lister(u=Depends(auth.courant)):
    return services.lister_demandes(u)


@app.post("/demandes")
async def creer(d: Demande, u=Depends(auth.courant)):
    if u.role != "client":
        raise HTTPException(403, "Réservé aux clients")
    urgence = diagnostiquer(d.texte)["urgence"] or "normal"  # ml.py renvoie None sous 8 caractères utiles

    num = await run_in_threadpool(
        services.creer_demande,
        u.id,
        d.texte,
        d.ville,
        d.metier,
        urgence
    )
    await run_in_threadpool(notifications.creer, num, "nouvelle")
    await signaler()
    return {"id": num, "urgence": urgence}


def date_rdv(valeur: str) -> datetime:
    try:
        date = datetime.fromisoformat(valeur)
    except ValueError:
        raise HTTPException(422, "Date de rendez-vous invalide")
    return date if date.tzinfo else date.replace(tzinfo=config.FUSEAU)


@app.post("/demandes/{num}/{action}")
async def agir(num: int, action: str, a: Action, u=Depends(auth.courant)):
    regles = {  # action : (rôle, champ obligatoire, opération)
        "devis": ("artisan", a.prix, lambda: services.envoyer_devis(num, u, a.prix, a.detail)),
        "accepter": ("client", a.rdv, lambda: services.accepter(num, u.id, date_rdv(a.rdv), a.devis_id)),
        "terminer": ("artisan", True, lambda: services.terminer(num, u.id)),
        "avis": ("client", a.note, lambda: services.noter(num, u.id, a.note, a.avis)),
        "annuler": (u.role if u.role in ("client", "artisan") else None, True, lambda: services.annuler(num, u, a.motif)),
        "modifier": ("artisan", a.prix, lambda: services.modifier_devis(num, u, a.prix, a.detail)),
        "retirer": ("artisan", True, lambda: services.modifier_devis(num, u)),
    }

    if action not in regles or regles[action][0] != u.role:
        raise HTTPException(403, "Action non autorisée")

    _, requis, operation = regles[action]

    if not requis:
        raise HTTPException(422, "Champ manquant")

    if not await run_in_threadpool(operation):
        raise HTTPException(409, "Cette demande n'est plus disponible")
    await run_in_threadpool(notifications.creer, num, action)
    await run_in_threadpool(courriel.prevenir, num, action)
    await signaler()
    return {"ok": True}


@app.delete("/demandes/{num}")
async def supprimer(num: int, u=Depends(auth.courant)):
    if u.role != "admin":
        raise HTTPException(403, "Réservé à l'administrateur")

    await run_in_threadpool(services.supprimer_demande, num)

    await signaler()
    return {"ok": True}

@app.get("/artisans")
def artisans(metier: str = "", ville: str = ""):
    return services.lister_artisans(metier, ville)

@app.get("/assistant/prompts")
def prompts():
    return [{"nom": n, "titre": t, "texte": x} for n, (t, x) in regles.PROMPTS.items()]


@app.get("/avis")
def avis():
    return services.derniers_avis()

app.include_router(comptes.routeur(notifier))
app.include_router(galerie.router)
app.include_router(notifications.router)
app.include_router(contact.router)
app.include_router(courriel.router)
app.include_router(aide.router)
courriel.apres_reinitialisation = lambda email: echecs.pop(email, None)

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
            await ws.send_json({"type": "diagnostic", **diagnostiquer(texte)})
    except WebSocketDisconnect:
        pass

    finally:
        sockets.pop(ws, None)