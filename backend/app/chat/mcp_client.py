"""Client MCP : lance mcp_server.py en stdio avec le jeton de la personne connectée."""
import json
import sys
from contextlib import asynccontextmanager
from datetime import timedelta

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

import app.core.config as config


class ErreurOutil(Exception):
    pass


class Outils:
    def __init__(self, session: ClientSession):
        self.session = session

    async def lister(self) -> dict:
        return {t.name: t for t in (await self.session.list_tools()).tools}

    async def appeler(self, nom: str, arguments: dict):
        r = await self.session.call_tool(nom, arguments, read_timeout_seconds=timedelta(seconds=30))
        textes = [c.text for c in r.content if c.type == "text"]
        if r.isError:
            raise ErreurOutil(" ".join(textes) or "échec de l'outil")
        if r.structuredContent is None:
            return json.loads(textes[0]) if textes else None
        donnees = r.structuredContent
        return donnees["result"] if set(donnees) == {"result"} else donnees  # listes emballées par FastMCP


@asynccontextmanager
async def ouvrir(jeton: str):
    # Le jeton passe par l'environnement du sous-processus, jamais par les arguments d'un outil.
    # Le SDK n'y ajoute que quelques variables système : DATABASE_URL n'est pas transmise.
    parametres = StdioServerParameters(
        command=sys.executable,
        args=[str(config.DOSSIER / "mcp_server.py")],
        cwd=str(config.DOSSIER),
        env={"ARTISPRO_TOKEN": jeton, "ARTISPRO_CHAT": "1", "ARTISPRO_API": config.ARTISPRO_API,
             "PYTHONUTF8": "1", "PYTHONWARNINGS": "ignore::FutureWarning"},
    )
    async with stdio_client(parametres) as (lecture, ecriture):
        async with ClientSession(lecture, ecriture) as session:
            await session.initialize()
            yield Outils(session)