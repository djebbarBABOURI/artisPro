# ArtisPro : backend

API FastAPI avec PostgreSQL, scikit-learn, MCP et Ollama.

## Prérequis
- Python 3.12, PostgreSQL, PowerShell
- [Ollama](https://ollama.com), pour l'assistant
- Node.js, pour MCP Inspector

## 1. Bases de données

Ouvrir `psql -U postgres`, puis :

```sql
CREATE USER artispro WITH PASSWORD 'ton-mot-de-passe';
CREATE DATABASE artispro OWNER artispro;
CREATE DATABASE artispro_test OWNER artispro;
\q
```

## 2. Installation

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env   # première fois seulement, puis adapter les mots de passe
python -m alembic -c alembic.ini upgrade head
python seed.py
```

Pour l'envoi des courriels, ajouter dans `.env` : `SMTP_HOST`, `SMTP_PORT` (587 par défaut), `SMTP_FROM`, `SMTP_USER` et `SMTP_PASSWORD`.

Vérifier la connexion (résultat attendu : `Connexion PostgreSQL OK`) :

```powershell
python -c "import app.core.db as db; c = db.moteur().connect(); print('Connexion PostgreSQL OK'); c.close()"
```

## 3. Lancement

```powershell
ollama pull qwen2.5:3b
python -m uvicorn main:app --reload
```

- API : http://127.0.0.1:8000
- Documentation interactive : http://127.0.0.1:8000/docs
- Arrêt : `Ctrl + C`, puis `deactivate`

Comptes : voir `seed.py` (mot de passe initial `demo1234`, admin `admin@artispro.dz`).

## 4. Migrations et tables

```powershell
python -m alembic -c alembic.ini current   # version actuelle
python -m alembic -c alembic.ini history   # historique
psql -U artispro -h localhost -d artispro
```

Dans `psql` : `\dt` (tables), `\d users`, `\d messages`, `\q` (quitter).

Le retour en arrière (`downgrade`) n'est pas possible avec les migrations actuelles : sauvegarder la base avant une mise à jour.

## 5. Diagnostic (scikit-learn)

`ml/ml.py` propose le métier et l'urgence (TF-IDF et régression logistique), à partir de `ml/data.csv`.

```powershell
python -m ml.evaluer
```

Évaluation sur 1 406 descriptions, validation croisée en 5 groupes (`StratifiedGroupKFold`), qui limite les fuites entre variantes d'une même description.

| Indicateur | Métier | Urgence |
|---|---|---|
| Accuracy | 93 % | 98 % |
| Précision (macro) | 93 % | 98 % |
| Rappel (macro) | 93 % | 98 % |
| F1-score (macro) | 93 % | 98 % |

| Métier | F1-score |
|---|---|
| Chauffage | 96 % |
| Peinture | 96 % |
| Menuiserie | 94 % |
| Plomberie | 94 % |
| Électricité | 93 % |
| Jardinage | 92 % |
| Maçonnerie | 90 % |

Urgence : F1-score de 98 % pour « normal » comme pour « urgent ». La maçonnerie reste la catégorie à améliorer.

## 6. Assistant (Ollama et MCP)

Ollama exécute en local le modèle `qwen2.5:3b`, qui choisit les outils à appeler. Le backend lance lui-même `app/chat/mcp_server.py` (transport STDIO). Dans le site, aucune demande n'est envoyée sans la confirmation du client.

| Outil | Paramètres | Rôle |
|---|---|---|
| `diagnostiquer_probleme` | `description` | Proposer le métier et l'urgence |
| `chercher_artisans` | `metier`, `ville` (facultatif, `""`), `note_minimale` (facultatif, `0`) | Chercher des artisans |
| `mes_demandes` | aucun | Lister ses demandes |
| `creer_demande` | `texte`, `ville`, `metier` | Préparer une demande |

`metier` doit être une valeur de `app.core.metiers.METIERS` : Plomberie, Electricité, Chauffage, Peinture, Menuiserie, Maçonnerie, Jardinage.

## 7. Tester avec MCP Inspector

L'API doit déjà tourner sur le port 8000.

```powershell
npx -y @modelcontextprotocol/inspector
```

| Paramètre | Valeur |
|---|---|
| Transport | `STDIO` |
| Command | `<chemin du projet>\backend\.venv\Scripts\python.exe` |
| Arguments | `-m app.chat.mcp_server` |
| Working Directory | `<chemin du projet>\backend` |

Variables d'environnement, avec un compte client validé de `seed.py` :

```env
ARTISPRO_EMAIL=ines.bouzid@artispro.dz
ARTISPRO_PASSWORD=demo1234
ARTISPRO_API=http://127.0.0.1:8000
```

Exemples (choisir l'outil, remplir, puis **Run**) :

`diagnostiquer_probleme` : métier et urgence attendus.

```json
{ "description": "Mon robinet fuit et l'eau coule en permanence." }
```

`chercher_artisans` : liste d'artisans attendue.

```json
{ "metier": "Plomberie", "ville": "Alger" }
```

`mes_demandes` : aucun paramètre, liste des demandes du compte.

`creer_demande` : numéro et urgence de la demande attendus.

```json
{ "texte": "Réparer une fuite d'eau dans ma cuisine.", "ville": "Alger", "metier": "Plomberie" }
```

## 8. Tests

```powershell
python -m pytest -v
```

## 9. Aide documentaire (RAG)

```powershell
ollama pull bge-m3
```