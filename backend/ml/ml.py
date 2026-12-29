"""Classification du métier et de l'urgence (TF-IDF + régression logistique)."""
import csv
import unicodedata
from functools import lru_cache
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

DATA = Path(__file__).parent / "data.csv"
SEUIL = 0.30  # en dessous, on demande des précisions
DANGERS = (
    "odeur de gaz",
    "sent le gaz",
    "fuite de gaz",
    "gaz dans la maison",
    "etincelle",
    "etincelles",
    "court circuit",
    "court-circuit",
    "fumee",
    "fume",
    "brule",
    "incendie",
    "feu",
    "fil electrique denude",
    "electrocution",
    "risque electrique",
)

def normaliser(texte: str) -> str:
    sans_accents = unicodedata.normalize("NFKD", texte.lower())
    return "".join(c for c in sans_accents if not unicodedata.combining(c))


def charger():
    with DATA.open(encoding="utf-8-sig") as f:
        lecteur = csv.DictReader(f, delimiter=";")

        print("Colonnes CSV :", lecteur.fieldnames)

        lignes = list(lecteur)

    print("Nombre de données :", len(lignes))

    return (
        [normaliser(l["texte"]) for l in lignes],
        [l["metier"].strip() for l in lignes],
        [l["urgence"].strip() for l in lignes]
    )


def pipeline():
    return make_pipeline(
        TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            sublinear_tf=True
        ),
        LogisticRegression(
            alpha=0.125,
            max_iter=2000,
            class_weight="balanced"
        ),
    )


@lru_cache
def modeles():
    textes, metiers, urgences = charger()
    return pipeline().fit(textes, metiers), pipeline().fit(textes, urgences)


def diagnostiquer(texte: str) -> dict:
    propre = normaliser(texte.strip())
    if len(propre) < 8:
        return {"metier": None, "confiance": 0.0, "urgence": None, "alerte": None}
    m_metier, m_urgence = modeles()
    probas = m_metier.predict_proba([propre])[0]
    i = probas.argmax()
    confiance = round(float(probas[i]), 2)
    danger = any(d in propre for d in DANGERS)  # règle fixe, prioritaire sur le modèle
    return {
        "metier": str(m_metier.classes_[i]) if confiance >= SEUIL else None,
        "confiance": confiance,
        "urgence": "urgent" if danger else str(m_urgence.predict([propre])[0]),
        "alerte": ("Danger possible : éloignez-vous et appelez la Protection civile (14)."
                   if danger else None),
    }

if __name__ == "__main__":
    while True:
        texte = input("\nDécris ton problème (ou 'quit' pour quitter) : ")

        if texte.lower() == "quit":
            break

        resultat = diagnostiquer(texte)

        print("\nRésultat :")
        print("Métier :", resultat["metier"])
        print("Confiance :", resultat["confiance"])
        print("Urgence :", resultat["urgence"])
        print("Alerte :", resultat["alerte"])