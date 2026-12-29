"""API réelle (uvicorn), vrai serveur MCP, vrai PostgreSQL de test et faux serveur Ollama."""
import json
import os
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy.engine import make_url


def port_libre():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


RACINE = Path(__file__).parent.parent
load_dotenv(RACINE / ".env", encoding="utf-8-sig")
URL_TEST = os.getenv("DATABASE_URL_TEST", "").replace("postgresql://", "postgresql+psycopg://", 1)
if not URL_TEST:
    pytest.exit("DATABASE_URL_TEST manquante (voir backend/.env.example)", returncode=2)
_test = make_url(URL_TEST)
_principale = os.getenv("DATABASE_URL")
if "test" not in (_test.database or "") or (_principale and make_url(_principale).database == _test.database):
    pytest.exit("Refus : DATABASE_URL_TEST doit viser une base distincte dont le nom contient « test ».",
                returncode=2)

PORT_API, PORT_LLM, PORT_FERME = port_libre(), port_libre(), port_libre()
os.environ.update(DATABASE_URL=URL_TEST, ARTISPRO_API=f"http://127.0.0.1:{PORT_API}",
                  OLLAMA_URL=f"http://127.0.0.1:{PORT_LLM}", OLLAMA_MODEL="qwen2.5:3b", ARTISPRO_TZ="Africa/Algiers")


class FauxOllama:
    """Rejoue des réponses écrites à l'avance, au format NDJSON d'/api/chat."""

    def __init__(self):
        self.reinitialiser()

    def reinitialiser(self):
        self.reponses, self.requetes, self.modeles, self.delai = [], [], ["qwen2.5:3b"], 0

    def texte(self, contenu):
        self.reponses.append({"content": contenu})

    def outil(self, nom, **arguments):
        self.reponses.append({"tool_calls": [{"function": {"name": nom, "arguments": arguments}}]})


faux = FauxOllama()


class Gestionnaire(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def envoyer(self, code, corps: bytes):
        self.send_response(code)
        self.send_header("Content-Length", str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def do_GET(self):
        self.envoyer(200, json.dumps({"models": [{"name": m} for m in faux.modeles]}).encode())

    def do_POST(self):
        requete = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        faux.requetes.append(requete)
        time.sleep(faux.delai)
        if requete["model"] not in faux.modeles:
            return self.envoyer(404, json.dumps({"error": f"model '{requete['model']}' not found"}).encode())
        r = faux.reponses.pop(0) if faux.reponses else {"content": "Bonjour."}
        texte = r.get("content", "")
        morceaux = [{"message": {"role": "assistant", "content": texte[i:i + 6]}, "done": False}
                    for i in range(0, len(texte), 6)]
        if "tool_calls" in r:
            morceaux.append({"message": {"role": "assistant", "content": "", "tool_calls": r["tool_calls"]},
                             "done": False})
        morceaux.append({"message": {"role": "assistant", "content": ""}, "done": True})
        self.envoyer(200, "".join(json.dumps(m) + "\n" for m in morceaux).encode())


@pytest.fixture(scope="session")
def serveurs():
    import uvicorn
    from alembic import command
    from alembic.config import Config

    command.upgrade(Config(str(RACINE / "alembic.ini")), "head")
    llm = ThreadingHTTPServer(("127.0.0.1", PORT_LLM), Gestionnaire)
    threading.Thread(target=llm.serve_forever, daemon=True).start()

    import app.core.db as db
    from sqlalchemy import text
    with db.moteur().begin() as c:  # l'API vérifie au démarrage que le schéma existe
        c.execute(text("SELECT 1 FROM users LIMIT 1"))
    from main import app
    api = uvicorn.Server(uvicorn.Config(app, port=PORT_API, log_level="warning"))
    fil = threading.Thread(target=api.run, daemon=True)
    fil.start()
    while not api.started:
        assert fil.is_alive(), "l'API n'a pas démarré"
        time.sleep(0.05)
    yield
    api.should_exit = True
    fil.join(5)
    llm.shutdown()


# Comptes fixes des tests : ta liste dans seed.py peut changer librement.
COMPTES_TEST = [
    ("Administrateur", "admin", "admin"),
    ("Nadia Cherif", "client", "client"),
    ("Yacine Haddad", "plombier", "artisan", "Plomberie", "Bejaia"),
    ("Samira Belkacem", "electricien", "artisan", "Electricité", "Alger"),
]


@pytest.fixture
def base(serveurs, monkeypatch):
    import app.core.config as config
    import app.core.db as db
    import seed
    from sqlalchemy import text

    # sécurité : ne jamais vider une autre base que celle des tests
    if db.moteur().url.database != _test.database or str(PORT_LLM) not in config.OLLAMA_URL:
        pytest.exit("Refus : la configuration a été chargée avant celle des tests.", returncode=2)
    monkeypatch.setattr(seed, "COMPTES", COMPTES_TEST)
    with db.moteur().begin() as c:
        tables = ", ".join(t.name for t in db.Base.metadata.sorted_tables)
        c.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    seed.semer()
    faux.reinitialiser()
    yield faux