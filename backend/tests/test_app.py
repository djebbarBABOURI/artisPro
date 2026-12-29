from outils import valider
"""Parcours existant et contraintes de la base."""
import threading
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, text, update
from sqlalchemy.exc import IntegrityError

import pytest

from outils import http, inscrire, jeton

DEMANDE = {"texte": "l'eau coule sous l'évier", "ville": "Bejaia", "metier": "Plomberie"}


def test_parcours_complet(base):
    with http(jeton("client")) as client, http(jeton("plombier")) as plombier, http(jeton("electricien")) as elec:
        n = client.post("/demandes", json=DEMANDE).json()["id"]
        url = f"/demandes/{n}/"
        assert elec.post(url + "devis", json={"prix": 1}).status_code == 409
        for action, corps, qui in [("devis", {"prix": "3500"}, plombier), ("accepter", {"rdv": "2027-01-05T10:00"}, client),
                                   ("terminer", {}, plombier), ("avis", {"note": 5}, client)]:
            assert qui.post(url + action, json=corps).status_code == 200
        assert client.post(url + "avis", json={"note": 1}).status_code == 409
        d = client.get("/demandes").json()[0]
        assert (d["prix"], d["rdv"], d["note"], d["statut"]) == (3500, "2027-01-05T10:00", 5, "terminee")
        assert d["artisan"] == "Yacine Haddad" and d["client"] == "Nadia Cherif"
        assert elec.get("/demandes").json() == []
        assert client.get("/artisans", params={"metier": "Plomberie"}).json()[0]["note"] == 5
    with http() as anonyme:
        assert anonyme.get("/demandes").status_code == 401
    with http(jeton("admin")) as admin:
        assert admin.delete(f"/demandes/{n}").status_code == 200  # devis, rendez-vous, avis en cascade
        assert admin.get("/demandes").json() == []


def test_deux_artisans_ne_prennent_pas_la_meme_demande(base):
    rivaux = [jeton("plombier")] + [inscrire(f"plombier{i}", "artisan", metier="Plomberie") for i in range(5)]
    with http(jeton("client")) as client:
        for _ in range(5):
            n = client.post("/demandes", json=DEMANDE).json()["id"]
            depart, codes = threading.Barrier(len(rivaux)), []

            def proposer(j):
                with http(j) as c:
                    depart.wait()
                    codes.append(c.post(f"/demandes/{n}/devis", json={"prix": 100}).status_code)

            fils = [threading.Thread(target=proposer, args=(j,)) for j in rivaux]
            [f.start() for f in fils]
            [f.join() for f in fils]
            assert codes == [200] * len(rivaux)  # un devis par artisan
            with http(rivaux[0]) as c:
                assert c.post(f"/demandes/{n}/devis", json={"prix": 90}).status_code == 409


def test_session_expire_apres_24_heures(base):
    import app.core.db as db
    with http(jeton("client")) as c:
        with db.session() as s:
            session = s.scalar(select(db.SessionConnexion))
            duree = session.expire_le - session.cree_le
        assert timedelta(hours=23, minutes=59) < duree <= timedelta(hours=24, seconds=5)
        assert c.get("/demandes").status_code == 200
        with db.session() as s, s.begin():
            s.execute(update(db.SessionConnexion).values(expire_le=datetime.now(timezone.utc)))
        assert c.get("/demandes").status_code == 401


def test_contraintes_de_la_base(base):
    import app.core.db as db
    for requete in ["UPDATE users SET role='pirate'",
                    "INSERT INTO demandes(client_id,texte,ville,metier,urgence) VALUES(999,'x','x','Plomberie','normal')",
                    "INSERT INTO demandes(client_id,texte,ville,metier,urgence,statut) VALUES(2,'x','x','Plomberie','normal','volee')",
                    "INSERT INTO avis(demande_id,note) VALUES(999,6)"]:
        with pytest.raises(IntegrityError), db.moteur().begin() as c:
            c.execute(text(requete))


def test_migration_conforme_aux_modeles(serveurs):
    from alembic import command
    from alembic.config import Config
    from conftest import RACINE
    command.check(Config(str(RACINE / "alembic.ini")))  # lève une erreur si un modèle a changé sans migration


def test_compte_message_blocage():
    import main
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        def jeton(nom):
            r = c.post("/connexion", json={"email": f"{nom}@artispro.dz", "mdp": "demo1234"}).json()
            return {"Authorization": f"Bearer {r['token']}"}, r["user"]["id"]
        client, _ = jeton("client")
        admin, _ = jeton("admin")
        _, plombier = jeton("plombier")
        assert c.post(f"/messages/{plombier}", headers=client, json={"texte": "Bonjour"}).status_code == 200
        c.post(f"/admin/artisans/{plombier}", headers=admin)
        assert plombier not in [a["id"] for a in c.get("/artisans").json()]
        c.post(f"/admin/artisans/{plombier}", headers=admin)
        assert c.get("/admin/artisans", headers=client).status_code == 403
        p = c.put("/moi", headers=client, json={"nom": "Nadia C", "email": "client@artispro.dz"})
        assert p.json()["nom"] == "Nadia C"
        faux = {"email": "inconnu@artispro.dz", "mdp": "mauvais123"}
        assert [c.post("/connexion", json=faux).status_code for _ in range(6)][-1] == 429


def test_deux_devis_et_disponibilites():
    import main
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        def creer(nom, role):
            corps = {"nom": nom, "email": f"{nom}@artispro.dz", "mdp": "demo1234", "role": role, "metier": "Peinture", "ville": "Alger"}
            r = valider(c, corps)
            return {"Authorization": f"Bearer {r['token']}"}, r["user"]["id"]
        client, _ = creer("cli2", "client")
        admin = {"Authorization": "Bearer " + c.post("/connexion", json={"email": "admin@artispro.dz", "mdp": "demo1234"}).json()["token"]}
        n = c.post("/demandes", headers=client, json={"texte": "Peindre le salon", "ville": "Alger", "metier": "Peinture"}).json()["id"]
        for nom, prix in (("peintre_a", 900), ("peintre_b", 700)):
            h, num = creer(nom, "artisan")
            assert c.post(f"/demandes/{n}/devis", headers=h, json={"prix": prix}).status_code == 200
            c.put("/moi", headers=h, json={"nom": nom, "email": f"{nom}@artispro.dz", "dispos": [{"jour": 1, "debut": "08:00", "fin": "12:00"}]})
        offres = next(d for d in c.get("/demandes", headers=client).json() if d["id"] == n)["offres"]
        assert [o["prix"] for o in offres] == [700, 900]
        def choisir(rdv):
            return c.post(f"/demandes/{n}/accepter", headers=client, json={"rdv": rdv, "devis_id": offres[0]["id"]}).status_code
        assert choisir("2027-01-06T10:00") == 409  # mercredi : indisponible
        assert choisir("2027-01-05T10:00") == 200


def test_photos_et_statistiques():
    import main
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        def jeton(nom):
            r = c.post("/connexion", json={"email": f"{nom}@artispro.dz", "mdp": "demo1234"}).json()
            return {"Authorization": f"Bearer {r['token']}"}
        h = jeton("plombier")
        assert c.post("/photos", headers=h, content=b"<script>").status_code == 415
        assert c.post("/photos", headers=h, content=b"\x89PNG\r\n\x1a\n" + b"0" * 3_000_000).status_code == 413
        assert c.post("/photos?titre=Evier", headers=h, content=b"\x89PNG\r\n\x1a\nabc").status_code == 200
        num = c.get("/moi/photos", headers=h).json()[0]["id"]
        assert c.get(f"/photos/{num}").headers["content-type"] == "image/png"
        c.delete(f"/photos/{num}", headers=jeton("client"))
        assert c.get(f"/photos/{num}").status_code == 200
        num = c.post("/moi/photo", headers=h, content=b"\x89PNG\r\n\x1a\nabc").json()["avatar"]
        assert c.get(f"/avatars/{num}").status_code == 200
        num = c.post("/moi/photo", headers=h, content=b"\x89PNG\r\n\x1a\nabc").json()["avatar"]
        assert c.get(f"/avatars/{num}").status_code == 200
        assert c.get("/admin/stats", headers=h).status_code == 403
        assert c.get("/admin/stats", headers=jeton("admin")).status_code == 200


def test_mot_de_passe_oublie(monkeypatch):
    import main
    from fastapi.testclient import TestClient
    envois = []
    monkeypatch.setattr(main.courriel, "envoyer", lambda *a: envois.append(a))
    with TestClient(main.app) as c:
        corps = {"nom": "Oubli", "email": "oubli@artispro.dz", "mdp": "demo1234", "role": "client"}
        session = {"Authorization": "Bearer " + valider(c, corps)["token"]}
        envois.clear()
        assert c.post("/mdp-oublie", json={"email": "personne@artispro.dz"}).json() == {"ok": True} and not envois
        c.post("/mdp-oublie", json={"email": "oubli@artispro.dz"})
        jeton = envois[0][2].split("#jeton=")[1]
        nouveau = {"jeton": jeton, "mdp": "nouveau123"}
        assert c.post("/mdp-reinitialiser", json=nouveau).status_code == 200
        assert c.post("/mdp-reinitialiser", json=nouveau).status_code == 400  # usage unique
        assert c.get("/moi", headers=session).status_code == 401
        assert c.post("/connexion", json={"email": "oubli@artispro.dz", "mdp": "nouveau123"}).status_code == 200


def test_validation_et_notes():
    import main
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        corps = {"nom": "Neuf", "email": "neuf@artispro.dz", "mdp": "demo1234", "role": "client"}
        assert c.post("/inscription", json=corps).json() == {"attente": True}
        assert c.post("/connexion", json=corps).status_code == 403
        h = {"Authorization": "Bearer " + c.post("/connexion", json={"email": "admin@artispro.dz", "mdp": "demo1234"}).json()["token"]}
        assert c.post("/admin/metiers", headers=h, json={"nom": "Vitrerie"}).status_code == 404
        assert len(c.get("/metiers").json()) == 7
        assert c.put("/notes/2027-01-02", headers=h, json={"texte": "Rappel"}).status_code == 200
        assert c.get("/notes", headers=h).json() == {"2027-01-02": "Rappel"}
        c.delete("/notes/2027-01-02", headers=h)
        assert c.get("/notes", headers=h).json() == {}


def test_compte_bloque():
    import main
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        corps = {"nom": "Bloque", "email": "bloque@artispro.dz", "mdp": "demo1234", "role": "client"}
        r = valider(c, corps)
        session = {"Authorization": f"Bearer {r['token']}"}
        admin = {"Authorization": "Bearer " + c.post("/connexion", json={"email": "admin@artispro.dz", "mdp": "demo1234"}).json()["token"]}
        assert c.post(f"/admin/bloquer/{r['user']['id']}", headers=admin).status_code == 200
        assert c.get("/moi", headers=session).status_code == 401
        assert c.post("/connexion", json=corps).status_code == 403
        c.post(f"/admin/bloquer/{r['user']['id']}", headers=admin)
        assert c.post("/connexion", json=corps).status_code == 200