import json

import httpx
from websockets.sync.client import connect

from conftest import PORT_API

API = f"http://127.0.0.1:{PORT_API}"


def http(jeton=None):
    entetes = {"Authorization": "Bearer " + jeton} if jeton else {}
    return httpx.Client(base_url=API, headers=entetes, timeout=30, trust_env=False)


def jeton(nom):
    with http() as c:
        return c.post("/connexion", json={"email": f"{nom}@artispro.dz", "mdp": "demo1234"}).json()["token"]


def inscrire(nom, role="client", **champs):
    with http() as c:
        corps = {"nom": nom, "email": f"{nom}@artispro.dz", "mdp": "demo1234", "role": role, **champs}
        return valider(c, corps)["token"]


class Chat:
    def __init__(self, jeton_):
        self.connexion = connect(f"ws://127.0.0.1:{PORT_API}/ws/chat", proxy=None)
        self.ws = self.connexion.__enter__()
        self.ws.send(json.dumps({"token": jeton_}))
        self.accueil = self.lire()

    def lire(self):
        return json.loads(self.ws.recv(timeout=60))

    def dire(self, texte):
        """Envoie un message et renvoie tous les événements jusqu'à « fin »."""
        self.ws.send(json.dumps({"texte": texte}))
        evenements = []
        while (m := self.lire())["type"] != "fin":
            evenements.append(m)
        return evenements

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.connexion.__exit__(*a)


def de_type(evenements, type_):
    return [e for e in evenements if e["type"] == type_]


def noms_outils(evenements):
    return [e["nom"] for e in de_type(evenements, "outil")]


def reponse(evenements):
    return "".join(e["delta"] for e in de_type(evenements, "texte"))


def valider(c, corps):
    """Inscrit, fait valider par l'admin, puis connecte."""
    assert c.post("/inscription", json=corps).status_code == 200
    jeton_admin = c.post("/connexion", json={"email": "admin@artispro.dz", "mdp": "demo1234"}).json()["token"]
    entetes = {"Authorization": f"Bearer {jeton_admin}"}
    num = next(u["id"] for u in c.get("/admin/artisans", headers=entetes).json() if u["email"] == corps["email"])
    c.post(f"/admin/artisans/{num}", headers=entetes)
    return c.post("/connexion", json=corps).json()