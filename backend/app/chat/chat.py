"""Routes de l'assistant : WebSocket /ws/chat et confirmation des actions."""
import asyncio
import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import func, select, update

import app.chat.assistant as assistant
import app.core.auth as auth
import app.core.db as db
import app.chat.llm as llm
import app.chat.mcp_client as mcp_client

journal = logging.getLogger("artispro.chat")


def traiter_action(action_id: uuid.UUID, user_id: int, statut: str) -> tuple[str, dict]:
    """Passe une action en attente à un nouveau statut, une seule fois et avant expiration."""
    A = db.Action
    with db.session() as s, s.begin():
        ligne = s.execute(update(A)
                          .where(A.id == action_id, A.user_id == user_id, A.statut == "en_attente",
                                 A.expire_le > func.now())
                          .values(statut=statut, traitee_le=func.now())
                          .returning(A.outil, A.arguments)).first()
        if ligne:
            return ligne.outil, ligne.arguments
        existante = s.scalar(select(A).where(A.id == action_id, A.user_id == user_id))
    if not existante:
        raise HTTPException(404, "Action introuvable")
    if existante.statut == "en_attente":
        raise HTTPException(410, "Cette proposition a expiré (10 minutes). Refaites votre demande.")
    raise HTTPException(409, "Cette proposition a déjà été traitée")


def marquer_echec(action_id):
    with db.session() as s, s.begin():
        s.execute(update(db.Action).where(db.Action.id == action_id).values(statut="echouee"))


def routeur(origines: list[str]) -> APIRouter:
    r = APIRouter()

    @r.get("/chat/etat")
    async def etat(u=Depends(auth.client_connecte)):
        return {"probleme": await llm.etat()}

    @r.post("/chat/actions/{action_id}/confirmer")
    async def confirmer(action_id: uuid.UUID, u=Depends(auth.client_connecte), jeton=Depends(auth.jeton)):
        outil, arguments = await run_in_threadpool(traiter_action, action_id, u.id, "confirmee")
        resultat, erreur = None, None
        try:
            async with mcp_client.ouvrir(jeton) as mcp:
                try:
                    resultat = await mcp.appeler(outil, arguments)
                except Exception as e:
                    erreur = e
        except Exception as e:
            erreur = e
        if resultat is None:
            journal.warning("confirmation en échec : %s", erreur)
            await run_in_threadpool(marquer_echec, action_id)  # pas de rejeu : risque de doublon
            raise HTTPException(502, "L'envoi a échoué. Vérifiez vos demandes avant de recommencer.")
        return {"ok": True, "demande": resultat}

    @r.post("/chat/actions/{action_id}/annuler")
    def annuler(action_id: uuid.UUID, u=Depends(auth.client_connecte)):
        traiter_action(action_id, u.id, "annulee")
        return {"ok": True}

    @r.websocket("/ws/chat")
    async def discussion(ws: WebSocket):
        origine = ws.headers.get("origin")
        if origine and origine not in origines:
            return await ws.close(code=1008)
        await ws.accept()
        try:
            # Jeton dans le premier message plutôt que dans l'URL, qui finit dans les journaux.
            jeton = str((await asyncio.wait_for(ws.receive_json(), 10)).get("token", ""))
            user = await run_in_threadpool(auth.par_token, jeton)
            if not user or user.role != "client":
                await ws.send_json({"type": "refus", "texte": "Assistant réservé aux clients connectés."})
                return await ws.close(code=1008)
            conv = assistant.Conversation(user, jeton)
            await ws.send_json({"type": "pret"})
            ouvert = True

            async def envoyer(message):  # un onglet fermé en pleine réponse ne doit pas faire d'erreur
                nonlocal ouvert
                if ouvert:
                    try:
                        await ws.send_json(message)
                    except Exception:
                        ouvert = False

            while True:
                texte = str((await ws.receive_json()).get("texte", "")).strip()[:1000]
                if not texte:
                    continue
                if not await run_in_threadpool(auth.par_token, jeton):  # session expirée entre-temps
                    await ws.send_json({"type": "refus", "texte": "Session expirée, reconnectez-vous."})
                    return await ws.close(code=1008)
                await assistant.repondre(conv, texte, envoyer)
                await envoyer({"type": "fin"})
                if not ouvert:
                    break
        except WebSocketDisconnect:
            pass
        except (asyncio.TimeoutError, ValueError, AttributeError):  # message illisible
            await ws.close(code=1003)

    return r