# ArtisPro – Installation et lancement du Backend

## 1. Prérequis

- Python 3.12
- PostgreSQL
- PowerShell

## 2. Créer les bases de données

Se connecter à PostgreSQL :

```powershell
psql -U postgres
```

Créer l'utilisateur et les bases :

```sql
CREATE USER artispro WITH PASSWORD 'Artispro123';
CREATE DATABASE artispro OWNER artispro;
CREATE DATABASE artispro_test OWNER artispro;
\q
```

## 3. Configurer l'environnement

Se placer dans le backend :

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

Installer les dépendances :

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 5. Initialiser la base de données

Exécuter les migrations Alembic :

```powershell
python -m alembic -c alembic.ini upgrade head
```

Vérifier les tables :

```powershell
psql -U artispro -d artispro
```

```sql
\dt
\q
```

## 6. Vérifier la connexion

```powershell
python -c "import db; c = db.moteur().connect(); print('Connexion PostgreSQL OK'); c.close()"
```

Vérifier les modèles :

```powershell
postgres-# \c artispro artispro
Mot de passe pour l'utilisateur artispro :
Vous êtes maintenant connecté à la base de données « artispro » en tant qu'utilisateur « artispro ».
artispro-> \dt
                Liste des relations
 SchÚma |        Nom         | Type  | PropriÚtaire
--------+--------------------+-------+--------------
 public | actions_en_attente | table | artispro
 public | alembic_version    | table | artispro
 public | avis               | table | artispro
 public | demandes           | table | artispro
 public | devis              | table | artispro
 public | rendez_vous        | table | artispro
 public | sessions           | table | artispro
 public | users              | table | artispro
(8 lignes)


artispro-> \r
Le tampon de requête a été effacé.
artispro=> \dt
                Liste des relations
 SchÚma |        Nom         | Type  | PropriÚtaire
--------+--------------------+-------+--------------
 public | actions_en_attente | table | artispro
 public | alembic_version    | table | artispro
 public | avis               | table | artispro
 public | demandes           | table | artispro
 public | devis              | table | artispro
 public | rendez_vous        | table | artispro
 public | sessions           | table | artispro
 public | users              | table | artispro
(8 lignes)
```



Désactiver l'environnement virtuel :

```powershell
deactivate
```

