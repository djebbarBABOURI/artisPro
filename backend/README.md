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


## 12. Configuration et lancement du serveur MCP

Le serveur MCP du projet est défini dans le fichier `mcp_server.py`. Il utilise le transport **STDIO** et communique avec l'API FastAPI, qui doit être démarrée séparément sur le port `8000`.

### 1. Configuration de MCP Inspector

Pour connecter le serveur MCP dans MCP Inspector, utiliser les paramètres suivants :

| Paramètre | Valeur |
|---|---|
| Transport | `STDIO` |
| Command | `C:\Users\hp\Desktop\artispro\backend\.venv\Scripts\python.exe` |
| Arguments | `mcp_server.py` |
| Working Directory | `C:\Users\hp\Desktop\artispro\backend` |

Configurer également les variables d'environnement suivantes :

```env
ARTISPRO_EMAIL=client@artispro.dz
ARTISPRO_PASSWORD=demo1234
ARTISPRO_API=http://127.0.0.1:8000
```

### 2. Lancement de MCP Inspector

Depuis un terminal PowerShell, exécuter :

```powershell
npx -y @modelcontextprotocol/inspector
```

MCP Inspector permet alors de se connecter au serveur MCP et de tester ses outils.

### 3. Points à vérifier

- L'environnement virtuel Python doit être présent dans le dossier `backend`.
- Le fichier `mcp_server.py` doit être accessible depuis le répertoire de travail configuré.
- L'API FastAPI doit être démarrée séparément et accessible à l'adresse `http://127.0.0.1:8000`.
- Le serveur MCP doit être lancé avec Python via le transport `STDIO`.

### 4. Outils MCP disponibles et paramètres

Le serveur MCP `mcp_server.py` expose quatre outils permettant de diagnostiquer les problèmes, rechercher des artisans et gérer les demandes des clients.

| Outil | Paramètre | Type | Obligatoire | Valeur par défaut / Description |
|---|---|---|---|---|
| `diagnostiquer_probleme` | `description` | `str` | Oui | Description du problème rencontré par le client. |
| `chercher_artisans` | `metier` | `Metier` | Oui | Métier recherché. Valeur parmi les métiers définis dans `metiers.METIERS`. |
| `chercher_artisans` | `ville` | `str` | Non | Ville de recherche. Valeur par défaut : `""`. |
| `chercher_artisans` | `note_minimale` | `int` | Non | Note minimale des artisans. Valeur par défaut : `0`. |
| `mes_demandes` | Aucun | — | — | Récupère les demandes du client connecté. |
| `creer_demande` | `texte` | `str` | Oui | Description de la demande d'intervention. |
| `creer_demande` | `ville` | `str` | Oui | Ville où l'intervention est souhaitée. |
| `creer_demande` | `metier` | `Metier` | Oui | Métier correspondant à l'intervention. Valeur parmi les métiers définis dans `metiers.METIERS`. |

**Exemples de tests dans MCP Inspector**

Les exemples suivants peuvent être utilisés en sélectionnant l'outil correspondant dans MCP Inspector, puis en renseignant ses paramètres.

**1. `diagnostiquer_probleme`**

```json
{
  "description": "Mon robinet fuit et l'eau coule en permanence."
}
```

Résultat attendu : une analyse du problème et une identification du métier adapté.

**2. `chercher_artisans`**

```json
{
  "metier": "<valeur issue de METIERS>",
  "ville": "Lens",
  "note_minimale": 3
}
```

Résultat attendu : une liste des artisans correspondant au métier, à la ville et à la note minimale demandés.

**3. `mes_demandes`**

Cet outil ne nécessite aucun paramètre.

Il suffit de sélectionner `mes_demandes`, puis de cliquer sur **Run**.

Résultat attendu : la liste des demandes associées au client connecté.

**4. `creer_demande`**

```json
{
  "texte": "Je souhaite faire réparer une fuite d'eau dans ma cuisine.",
  "ville": "Lens",
  "metier": "<valeur issue de METIERS>"
}
```

Résultat attendu : une confirmation de création de la demande.

**Remarque :** pour les paramètres `metier`, il faut utiliser exactement l'une des valeurs définies dans la constante `METIERS` du fichier `metiers.py`. Les paramètres obligatoires doivent être renseignés avant l'exécution de l'outil.