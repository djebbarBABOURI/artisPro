"""Appels à Ollama (POST /api/chat, avec outils et réponse en flux)."""
import json

import httpx

import app.core.config as config

OPTIONS = {"temperature": 0.1, "num_ctx": 4096, "num_predict": 300}


class ErreurLLM(Exception):
    """Le message est destiné à l'utilisateur."""


def absent() -> str:
    return (f"Le modèle {config.OLLAMA_MODEL} n'est pas installé. "
            f"Lancez : ollama pull {config.OLLAMA_MODEL}")


def arrete() -> str:
    return f"Ollama ne répond pas ({config.OLLAMA_URL}). Démarrez Ollama puis réessayez."


def client(lecture=180):
    return httpx.AsyncClient(base_url=config.OLLAMA_URL, timeout=httpx.Timeout(lecture, connect=5),
                             trust_env=False)


async def discuter(messages: list, outils: list, sur_texte=None) -> tuple[str, list]:
    """Renvoie (texte, appels d'outils). sur_texte reçoit le texte au fil de l'eau."""
    corps = {"model": config.OLLAMA_MODEL, "messages": messages, "tools": outils, "stream": True,
             "options": OPTIONS, "keep_alive": "10m"}
    texte, appels, envoye, fini = "", [], 0, False
    try:
        async with client() as c, c.stream("POST", "/api/chat", json=corps) as r:
            if r.status_code != 200:
                detail = (await r.aread()).decode(errors="replace")
                if r.status_code == 404 and "model" in detail:
                    raise ErreurLLM(absent())
                raise ErreurLLM(f"Ollama a renvoyé une erreur ({r.status_code}).")
            async for ligne in r.aiter_lines():
                if not ligne.strip():
                    continue
                morceau = json.loads(ligne)
                if "error" in morceau:
                    raise ErreurLLM("Ollama a interrompu la réponse. Réessayez.")
                message = morceau.get("message") or {}
                texte += message.get("content") or ""
                appels += message.get("tool_calls") or []
                fini = fini or bool(morceau.get("done"))
                # Un appel d'outil mal formé arrive en texte ({...} ou <tool_call>) : on ne l'affiche pas.
                if sur_texte and texte.strip() and not texte.lstrip().startswith(("{", "<")):
                    await sur_texte(texte[envoye:])
                    envoye = len(texte)
    except httpx.ConnectError:
        raise ErreurLLM(arrete())
    except httpx.TimeoutException:
        raise ErreurLLM("Le modèle met trop de temps à répondre. Réessayez.")
    except (httpx.HTTPError, json.JSONDecodeError):
        raise ErreurLLM("La communication avec Ollama a échoué. Réessayez.")
    if not fini:  # flux coupé : la documentation d'Ollama le considère incomplet
        raise ErreurLLM("La réponse du modèle est incomplète. Réessayez.")
    return texte, appels


async def etat() -> str | None:
    """Message d'alerte si Ollama est arrêté ou le modèle absent, sinon None."""
    try:
        async with client(5) as c:
            r = await c.get("/api/tags")
            r.raise_for_status()
            noms = {m.get("name") for m in r.json().get("models", [])}
    except (httpx.HTTPError, ValueError):
        return arrete()
    voulu = config.OLLAMA_MODEL if ":" in config.OLLAMA_MODEL else config.OLLAMA_MODEL + ":latest"
    return None if voulu in noms else absent()