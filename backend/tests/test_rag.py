"""RAG testé avec un faux Ollama"""
import asyncio

import pytest

import numpy as np

import app.rag.moteur as moteur

MOTS = ("annul", "avis", "passe", "inscri", "devis", "contact")


async def faux(chemin, corps):
    if chemin == "/api/embed":
        return {"embeddings": [[float(t.lower().count(m)) for m in MOTS] for t in corps["input"]]}
    return {"message": {"content": "Réponse [1]"}}


DOC = """# Essai

## Annulation
On peut annuler une demande.

## Avis
On donne un avis après les travaux.

## Contact
Page de contact.
"""


@pytest.fixture(autouse=True)
def documents(tmp_path, monkeypatch):
    """Documents fixes : les tests ne dépendent pas de la documentation réelle."""
    (tmp_path / "essai.md").write_text(DOC, encoding="utf-8")
    monkeypatch.setattr(moteur, "DOCUMENTS", tmp_path)


def test_decoupage():
    passages = moteur.decouper()
    assert len(passages) == 3 and all(p["texte"] and p["titre"] for p in passages)


def test_recherche_et_sources(monkeypatch):
    monkeypatch.setattr(moteur, "_ollama", faux)
    moteur._cache.clear()
    r = asyncio.run(moteur.repondre("Comment annuler une demande ?"))
    assert r["reponse"] == "Réponse [1]"
    assert "Annulation" in [s["titre"] for s in r["sources"][:2]]


def test_hors_sujet(monkeypatch):
    monkeypatch.setattr(moteur, "_ollama", faux)
    moteur._cache.clear()
    r = asyncio.run(moteur.repondre("zzz qqq www"))
    assert r == {"reponse": moteur.INCONNU, "sources": []}


def test_question_de_suivi(monkeypatch):
    async def faux_suivi(chemin, corps):
        if chemin == "/api/chat" and "Réécris" in corps["messages"][0]["content"]:
            assert "Comment annuler" in corps["messages"][1]["content"]
            return {"message": {"content": "Que se passe-t-il après avoir annulé une demande ?"}}
        return await faux(chemin, corps)

    monkeypatch.setattr(moteur, "_ollama", faux_suivi)
    moteur._cache.clear()
    historique = [{"question": "Comment annuler une demande ?", "reponse": "Réponse [1]"}]
    r = asyncio.run(moteur.repondre("et après ?", historique))
    assert "Annulation" in [s["titre"] for s in r["sources"][:2]]


def test_sources_citees_seulement():
    passages = [{"source": "a.md", "titre": t, "texte": f"Texte {t}."} for t in "ABC"]
    texte, sources = moteur.citees("Voici la réponse [2].", passages)
    assert texte == "Voici la réponse [2]." and [s["titre"] for s in sources] == ["B"]
    texte, sources = moteur.citees("[1]", passages)
    assert texte == "Texte A. [1]" and len(sources) == 1


def test_langue():
    assert moteur.langue("كيف أنشئ طلبًا؟") == "ar"
    assert moteur.langue("How do I create a request?") == "en"
    assert moteur.langue("Comment créer une demande ?") == moteur.langue("et après ?") == "fr"


def test_nettoyage_et_bonne_source():
    passages = [{"source": "a.md", "titre": "Avis", "texte": "Donnez une note à l'artisan."},
                {"source": "a.md", "titre": "Créer", "texte": "Décrivez votre problème puis envoyez la demande."}]
    reponse = "Open Demandes, fill in Décrivez votre problème, then click Envoyer la demande."
    texte, sources = moteur.citees(f"{reponse} {moteur.INCONNU}", passages)
    assert texte == reponse and sources[0]["titre"] == "Créer"
    assert moteur.citees(moteur.INCONNU, passages) == (moteur.INCONNU, [])


@pytest.mark.parametrize("ecrit", ["(المرجع: 2)", "[2]", "extract 2", "المصدر رقم ٢"])
def test_formats_de_reference(ecrit):
    passages = [{"source": "a.md", "titre": t, "texte": f"Texte {t}."} for t in "ABC"]
    texte, sources = moteur.citees(f"لإنشاء طلب، افتح الصفحة /app. {ecrit}", passages)
    assert texte.endswith("[2]") and [s["titre"] for s in sources] == ["B"]


def test_question_en_arabe(monkeypatch):
    vu = []

    async def faux_arabe(chemin, corps):
        if chemin == "/api/embed":
            return await faux(chemin, corps)
        vu.append(corps["messages"])
        if "Réécris" in corps["messages"][0]["content"]:
            return {"message": {"content": "Comment annuler une demande ?"}}
        return {"message": {"content": "<think>x</think>جواب (المرجع: 1)"}}

    monkeypatch.setattr(moteur, "_ollama", faux_arabe)
    moteur._cache.clear()
    r = asyncio.run(moteur.repondre("كيف ألغي طلبًا؟"))
    assert r["reponse"] == "جواب [1]" and r["sources"][0]["titre"] == "Annulation"
    assert "باللغة العربية" in vu[-1][0]["content"]