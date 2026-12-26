# ArtisPro

Plateforme qui met en relation des clients et des artisans.

## Fonctionnalités
- Comptes client, artisan et admin, avec validation par l'admin
- Recherche d'artisans, demandes, devis, rendez-vous et avis
- Messagerie, calendrier et tableau de bord
- Français et arabe, mode clair et sombre
- Diagnostic de panne et assistant intelligent

## Technologies
| Partie | Outils |
|---|---|
| Interface | React, Vite, Tailwind CSS |
| Serveur | FastAPI, SQLAlchemy, Alembic |
| Base de données | PostgreSQL |
| Diagnostic | scikit-learn |
| Assistant | Ollama (`qwen2.5:3b`) et MCP |

## Démarrage
1. Installer et lancer le serveur : voir [backend/README.md](backend/README.md).
2. Dans un second terminal, à la racine du projet :

```powershell
npm install
npm run dev
```

3. Ouvrir http://localhost:5173