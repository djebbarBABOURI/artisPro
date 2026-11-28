# ArtisPro – Installation et lancement du Backend

## 1. Prérequis

- Python 3.12
- PostgreSQL
- PowerShell

## 2. Créer l'utilisateur et les bases de données

Se connecter à PostgreSQL :

```powershell
psql -U postgres
```

Créer l'utilisateur et les bases de données :

```sql
CREATE USER artispro WITH PASSWORD 'Artispro123';
CREATE DATABASE artispro OWNER artispro;
CREATE DATABASE artispro_test OWNER artispro;
\q
```

## 3. Configurer l'environnement

Se placer dans le dossier backend :

```powershell
cd backend
```

Créer le fichier `.env` :

```powershell
Copy-Item .env.example .env
```

Modifier les informations de connexion PostgreSQL dans `.env`.

## 4. Installer les dépendances

Créer l'environnement virtuel :

```powershell
py -3.12 -m venv .venv
```

Activer l'environnement :

```powershell
.\.venv\Scripts\Activate.ps1
```

Mettre à jour pip :

```powershell
python -m pip install --upgrade pip
```

Installer les dépendances :

```powershell
pip install -r requirements.txt
```

## 5. Initialiser la base de données

Exécuter les migrations Alembic :

```powershell
python -m alembic -c alembic.ini upgrade head
```

Cette commande applique toutes les migrations disponibles, notamment celles concernant les profils utilisateurs, les artisans et la messagerie.

## 6. Vérifier les migrations et les tables

Afficher la version actuelle des migrations :

```powershell
python -m alembic -c alembic.ini current
```

Afficher l'historique des migrations :

```powershell
python -m alembic -c alembic.ini history
```

Se connecter à PostgreSQL :

```powershell
psql -U artispro -d artispro
```

Afficher les tables :

```sql
\dt
```

Vérifier la structure des utilisateurs :

```sql
\d users
```

Vérifier la table de messagerie :

```sql
\d messages
```

Quitter PostgreSQL :

```sql
\q
```

## 7. Vérifier la connexion à PostgreSQL

Exécuter :

```powershell
python -c "import db; c = db.moteur().connect(); print('Connexion PostgreSQL OK'); c.close()"
```

Résultat attendu :

```text
Connexion PostgreSQL OK
```

## 8. Lancer le backend

Démarrer le serveur FastAPI :

```powershell
python -m uvicorn main:app --reload
```

L'API sera accessible à l'adresse :

```text
http://127.0.0.1:8000
```

Documentation interactive :

```text
http://127.0.0.1:8000/docs
```

## 9. Désactiver l'environnement virtuel

Après avoir arrêté le serveur avec `Ctrl + C` :

```powershell
deactivate
```

## 10. Commandes utiles

Appliquer les nouvelles migrations :

```powershell
python -m alembic -c alembic.ini upgrade head
```

Annuler la dernière migration :

```powershell
python -m alembic -c alembic.ini downgrade -1
```

Vérifier la migration actuelle :

```powershell
python -m alembic -c alembic.ini current
```


## 11. Résultats et conclusions : Évaluation du modèle ML

### Résultats obtenus

Le modèle a été évalué sur un dataset de 1 400 descriptions, avec une validation croisée en 5 groupes (StratifiedGroupKFold).

Indicateur	Classification métier	Classification urgence
Accuracy	94 %	97 %
Precision (macro)	94 %	97 %
Recall (macro)	93 %	97 %
F1-score (macro)	94 %	97 %

F1-score par métier :

Métier	F1-score
Chauffage	96 %
Électricité	93 %
Jardinage	92 %
Maçonnerie	90 %
Menuiserie	94 %
Peinture	94 %
Plomberie	96 %

Classification de l'urgence :

Niveau	F1-score
Normal	97 %
Urgent	97 %

### Conclusions
Le modèle identifie correctement les métiers avec une précision globale de 94 %.
La détection du niveau d'urgence atteint une accuracy de 97 %.
Les meilleures performances métier sont obtenues pour le chauffage et la plomberie (96 % de F1-score).
La maçonnerie présente les performances les plus faibles (90 % de F1-score), laissant une marge d'amélioration.
La validation croisée par groupes permet de limiter les fuites de données entre les variantes d'une même description.