# ArtisPro

Plateforme qui met en relation des clients et des artisans.

## Fonctionnalités
- Comptes client, artisan et admin, avec validation par l'admin
- Recherche d'artisans, demandes, devis, rendez-vous et avis
- Messagerie, notifications, calendrier et tableau de bord
- Photos de profil et galerie de réalisations
- Formulaire de contact avec suivi, réponses par l'admin
- Réinitialisation du mot de passe par courriel
- Français, arabe et anglais, mode clair et sombre
- Diagnostic de panne et assistant intelligent

## Technologies
| Partie | Outils |
|---|---|
| Interface | React, Vite, Tailwind CSS |
| Serveur | FastAPI, SQLAlchemy, Alembic |
| Base de données | PostgreSQL |
| Diagnostic | scikit-learn |
| Assistant | Ollama (`qwen2.5:3b`) et MCP |

## Architecture
```text
artispro/
├── backend/                 # API FastAPI
│   ├── app/
│   │   ├── core/            # configuration, base de données, authentification, métiers
│   │   ├── routes/          # comptes, contact, galerie, notifications
│   │   ├── services/        # logique métier et envoi des courriels
│   │   └── chat/            # assistant : WebSocket, Ollama, MCP, règles
│   ├── ml/                  # diagnostic de panne (modèle, données, évaluation)
│   ├── migrations/          # migrations Alembic
│   ├── tests/               # tests pytest
│   ├── main.py              # point d'entrée de l'API
│   ├── seed.py              # données de démonstration
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── requirements.txt
│   └── .env.example
├── public/                  # favicon, logo
├── src/                     # interface React
│   ├── assets/              # images
│   ├── components/
│   │   ├── accueil/         # sections de la page d'accueil
│   │   ├── artisans/        # liste, filtres, galerie, métiers
│   │   ├── auth/            # connexion et inscription
│   │   ├── chat/            # assistant, messagerie, notifications
│   │   ├── demandes/        # demandes, calendrier, tableau de bord
│   │   ├── layout/          # navbar, footer, menu latéral, logo
│   │   ├── support/         # support et suivi des messages
│   │   └── ui/              # composants réutilisables
│   ├── lib/                 # langue et thème
│   ├── locales/             # traductions (arabe, anglais)
│   ├── pages/               # pages associées aux routes
│   ├── Style/               # feuilles de style
│   ├── App.jsx              # routes
│   └── main.jsx             # point d'entrée
├── index.html
├── package.json
└── vite.config.js
```

## Pages
| Adresse | Page |
|---|---|
| `/` | Accueil |
| `/artisans` | Recherche d'artisans |
| `/app` | Espace connecté (client, artisan, admin) |
| `/contact` | Contact et suivi |
| `/mot-de-passe` | Mot de passe oublié |

## Démarrage
1. Installer et lancer le serveur : voir [backend/README.md](backend/README.md).
2. Dans un second terminal, à la racine du projet :

```powershell
npm install
npm run dev
```

3. Ouvrir http://localhost:5173

Par défaut, l'interface appelle l'API sur `http://localhost:8000`. Pour une autre adresse, définir `VITE_API_URL` dans un fichier `.env` à la racine.


## Aide documentaire (RAG)
Page `/aide` : questions sur la plateforme, réponses avec sources et prise en compte du contexte.

- `backend/app/rag/` : moteur de recherche et de réponse
- `backend/app/routes/aide.py` : route `POST /aide`
- `backend/documents/` : textes consultés
- `src/pages/aide.jsx` : interface