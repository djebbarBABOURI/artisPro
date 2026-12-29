"""Serveur MCP (stdio).

Lancé par le chat (ARTISPRO_CHAT=1) : agit uniquement avec le jeton ARTISPRO_TOKEN de la personne connectée.
Lancé par un autre client MCP : agit avec ARTISPRO_EMAIL et ARTISPRO_PASSWORD (compte de démonstration par défaut).
"""
import os
from typing import Any, Literal

import httpx
from mcp.server.fastmcp import FastMCP
import app.chat.regles as regles

import ml.ml as ml
from app.core.metiers import METIERS

mcp = FastMCP("artispro", log_level="WARNING")
API = os.getenv("ARTISPRO_API", "http://127.0.0.1:8000")
Metier = Literal[METIERS]


def appel(methode, chemin, **kw):
    jeton = os.getenv("ARTISPRO_TOKEN")
    if not jeton and os.getenv("ARTISPRO_CHAT") == "1":
        raise RuntimeError("Aucune session : reconnectez-vous.")  # jamais de compte de démonstration ici
    with httpx.Client(base_url=API, timeout=10, trust_env=False) as c:  # API locale : pas de proxy
        if not jeton:
            ids = {"email": os.getenv("ARTISPRO_EMAIL", "client@artispro.dz"),
                   "mdp": os.getenv("ARTISPRO_PASSWORD", "demo1234")}
            r = c.post("/connexion", json=ids)
            r.raise_for_status()
            jeton = r.json()["token"]
        r = c.request(methode, chemin, headers={"Authorization": "Bearer " + jeton}, **kw)
        r.raise_for_status()
        return r.json()


@mcp.tool()
def diagnostiquer_probleme(description: str) -> dict[str, Any]:
    """Trouve le métier et l'urgence d'une panne à partir de sa description. À utiliser dès qu'un problème est décrit."""
    return ml.diagnostiquer(description)


@mcp.tool()
def chercher_artisans(metier: Metier, ville: str = "", note_minimale: int = 0) -> list[dict[str, Any]]:
    """Cherche des artisans validés d'un métier. ville : facultative. note_minimale : de 0 à 5, seulement si la personne la demande."""
    liste = appel("GET", "/artisans", params={"metier": metier, "ville": ville})
    if not note_minimale:
        return liste
    return [a for a in liste if (a.get("note") or 0) >= note_minimale]


@mcp.tool()
def mes_demandes() -> list[dict[str, Any]]:
    """Affiche les demandes de l'utilisateur et leur statut."""
    return appel("GET", "/demandes")


@mcp.tool()
def creer_demande(texte: str, ville: str, metier: Metier) -> dict[str, Any]:
    """Propose une demande de dépannage. L'utilisateur doit la confirmer."""
    return appel("POST", "/demandes", json={"texte": texte, "ville": ville, "metier": metier})


def _publier(nom, titre, texte):
    mcp.prompt(name=nom, description=titre)(lambda: texte)


for _nom, (_titre, _texte) in regles.PROMPTS.items():
    _publier(_nom, _titre, _texte)


if __name__ == "__main__":
    mcp.run()