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