
"""Tests automatiques des règles de l'assistant ArtisPro."""

import app.chat.regles as regles
from ml.ml import diagnostiquer

TESTS_PANNE = [
    "Mon évier fuit",
    "Il y a une fuite d'eau",
    "Plus de courant dans la cuisine",
    "Mon chauffage ne fonctionne plus",
    "Les toilettes sont bouchées",
    "Je veux repeindre ma chambre",
    "Mon portail est cassé",
]

TESTS_ARTISAN = [
    "Trouve-moi un plombier",
    "Je cherche un électricien",
    "Il me faut un peintre à Oran",
    "Envoie-moi un chauffagiste",
]

TESTS_SUIVI = [
    "Où en sont mes demandes ?",
    "Je veux voir mon devis",
    "Quel est le statut de ma demande ?",
]

TESTS_VILLES = [
    ("à Oran", "Oran"),
    ("à Alger", "Alger"),
    ("à Tizi Ouzou", "Tizi Ouzou"),
    ("bonjour", ""),
    ("merci", ""),
]

def tester(titre, fonction, exemples):
    print(f"\n========== {titre} ==========")

    reussites = 0

    for texte in exemples:
        resultat = fonction(texte)

        if isinstance(resultat, tuple):
            entree, attendu = resultat
            ok = resultat_obtenu(entree, attendu)
        else:
            ok = bool(resultat)

        if ok:
            reussites += 1

        print(f"{'OK' if ok else 'À VÉRIFIER'} | {texte}")

    print(f"Résultat : {reussites}/{len(exemples)}")

tester.__test__ = False 

def resultat_obtenu(entree, attendu):
    return regles.ville_repondue(entree) == attendu


if __name__ == "__main__":

    tester(
        "Détection des pannes",
        lambda t: regles.decrit_une_panne(t, diagnostiquer(t)),
        TESTS_PANNE
    )

    tester(
        "Recherche d'artisans",
        regles.veut_un_artisan,
        TESTS_ARTISAN
    )

    tester(
        "Détection du suivi",
        regles.est_un_suivi,
        TESTS_SUIVI
    )

    tester(
        "Extraction des villes",
        lambda t: (t[0], t[1]),
        TESTS_VILLES
    )

    print("\nTests terminés.")
