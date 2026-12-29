"""Validation croisée : les variantes d'une même phrase restent dans le même pli."""
from sklearn.metrics import classification_report
from sklearn.model_selection import StratifiedGroupKFold, cross_val_predict

from ml.ml import charger, pipeline

textes, metiers, urgences = charger()
groupes = [t.removeprefix("bonjour, ").removeprefix("chez moi ") for t in textes]
cv = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)
for nom, y in (("Métier", metiers), ("Urgence", urgences)):
    pred = cross_val_predict(pipeline(), textes, y, groups=groupes, cv=cv)
    print(f"\n=== {nom} ===\n{classification_report(y, pred, zero_division=0)}")