# Tribal Flow

**Le Content Command Center pour les cr\u00e9ateurs ambitieux.**

Tribal Flow est un outil de productivit\u00e9 et de gestion de contenu con\u00e7u pour les cr\u00e9ateurs de contenu, entrepreneurs et d\u00e9veloppeurs qui veulent structurer leur workflow et rester disciplin\u00e9s.

Construit from scratch, sans framework frontend, sans CMS. Du code pur.

![Electron](https://img.shields.io/badge/Electron-33-47848F?style=flat-square&logo=electron&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.18-000000?style=flat-square&logo=express&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-Realtime-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## Pourquoi Tribal Flow ?

En tant que cr\u00e9ateur de contenu multi-plateforme, je n'ai trouv\u00e9 aucun outil qui couvre tout. Notion, trop lent. Trello, trop basique. Alors j'ai construit le mien.

Tribal Flow combine :
- **Gestion de projets vid\u00e9o** avec syst\u00e8me de cascade multi-plateforme
- **Productivit\u00e9 gamifi\u00e9e** avec XP, niveaux, qu\u00eates et streaks
- **Kanban** pour les t\u00e2ches au quotidien
- **Timer Pomodoro** int\u00e9gr\u00e9
- **Banque d'id\u00e9es** pour ne jamais manquer d'inspiration
- **Int\u00e9gration MCP** pour connecter l'IA \u00e0 vos donn\u00e9es r\u00e9elles

---

## Fonctionnalit\u00e9s

### Projets & Cascade
Chaque projet vid\u00e9o g\u00e9n\u00e8re automatiquement une **cascade de 10 contenus** :
- Vid\u00e9o YouTube longue
- 3 YouTube Shorts
- Carrousel Instagram
- Post Facebook
- Post X (Twitter)
- Post Threads
- Stories (x2)

Suivez la progression de chaque contenu : `\u00e0 faire` \u2192 `en cours` \u2192 `pr\u00eat` \u2192 `publi\u00e9`.

### Gamification
- **Syst\u00e8me XP** : gagnez de l'exp\u00e9rience en compl\u00e9tant des t\u00e2ches
- **Niveaux** : montez en grade au fil de votre progression
- **Qu\u00eates quotidiennes** : objectifs journaliers avec r\u00e9compenses
- **Streak** : maintenez votre s\u00e9rie de jours productifs
- **Achievements** : d\u00e9bloquez des badges

### Kanban & T\u00e2ches
Tableau Kanban avec trois colonnes : `\u00c0 faire`, `En cours`, `Termin\u00e9`.
Priorit\u00e9s (haute, moyenne, basse), dates limites, liens vers les projets.

### Timer Pomodoro
Sessions focus et pauses configur\u00e9es. Historique des sessions pour suivre votre temps de travail.

### Banque d'Id\u00e9es
Capturez vos id\u00e9es de contenu, classez-les par pilier (education, portfolio, preuve, offres, mindset) et par potentiel.

### Calendrier
Vue hebdomadaire de vos projets planifi\u00e9s.

### Int\u00e9gration MCP (Model Context Protocol)
Connectez Claude AI ou tout mod\u00e8le compatible MCP directement \u00e0 vos donn\u00e9es Tribal Flow. 30+ outils expos\u00e9s via le protocole JSON-RPC 2.0.

---

## Architecture

```
tribal-flow/
\u251c\u2500\u2500 main.js                  # Process principal Electron
\u251c\u2500\u2500 preload.js               # Bridge IPC s\u00e9curis\u00e9
\u251c\u2500\u2500 index.html               # Interface utilisateur
\u251c\u2500\u2500 app.js                   # Logique frontend (Vanilla JS)
\u251c\u2500\u2500 data.js                  # Utilitaires donn\u00e9es frontend
\u251c\u2500\u2500 styles.css               # UI Glassmorphism
\u251c\u2500\u2500 mcp-server.js            # Serveur MCP (JSON-RPC 2.0)
\u2502
\u251c\u2500\u2500 backend/
\u2502   \u251c\u2500\u2500 server.js            # Serveur Express.js
\u2502   \u251c\u2500\u2500 config.js            # Configuration
\u2502   \u251c\u2500\u2500 routes/              # 13 fichiers de routes API
\u2502   \u251c\u2500\u2500 services/            # Couche de persistance
\u2502   \u251c\u2500\u2500 middleware/           # Auth & gestion d'erreurs
\u2502   \u251c\u2500\u2500 ws/                  # Synchronisation WebSocket
\u2502   \u2514\u2500\u2500 data/                # Stockage JSON
\u2502
\u2514\u2500\u2500 build/                   # Assets pour le build Electron
```

### Stack Technique

| Couche | Technologie |
|--------|-------------|
| **Desktop** | Electron 33 |
| **Frontend** | Vanilla JavaScript, HTML5, CSS3 |
| **Backend** | Express.js 4.18, Node.js |
| **Temps r\u00e9el** | WebSocket (ws) |
| **Stockage** | JSON (pr\u00eat pour MongoDB) |
| **S\u00e9curit\u00e9** | Helmet, CORS, API Key auth |
| **IA** | MCP Protocol (JSON-RPC 2.0) |

---

## Installation

### Pr\u00e9requis
- [Node.js](https://nodejs.org/) 18+
- npm ou pnpm

### \u00c9tapes

```bash
# Cloner le repo
git clone https://github.com/blacktermi/tribalflow.git
cd tribalflow

# Installer les d\u00e9pendances frontend (Electron)
npm install

# Installer les d\u00e9pendances backend
cd backend
npm install
cd ..

# Configurer l'environnement backend
cp backend/.env.example backend/.env
# \u00c9diter backend/.env avec vos param\u00e8tres

# Lancer le backend
cd backend
npm run dev

# Dans un autre terminal, lancer l'app Electron
npm start
```

### Variables d'environnement

Cr\u00e9er un fichier `backend/.env` :

```env
PORT=3847
API_KEY=votre-cle-api-secrete
CORS_ORIGINS=*
WS_ENABLED=true
```

---

## API

Le backend expose une API REST sur `/api/v1/` :

| M\u00e9thode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/health` | \u00c9tat du serveur |
| `GET` | `/api/v1/projects` | Liste des projets |
| `POST` | `/api/v1/projects` | Cr\u00e9er un projet |
| `GET` | `/api/v1/ideas` | Banque d'id\u00e9es |
| `GET` | `/api/v1/tasks` | T\u00e2ches Kanban |
| `GET` | `/api/v1/calendar` | Calendrier |
| `GET` | `/api/v1/stats` | KPIs & statistiques |
| `GET` | `/api/v1/profile` | Profil (XP, niveau, streak) |
| `GET` | `/api/v1/quests` | Qu\u00eates quotidiennes |
| `GET` | `/api/v1/settings` | Param\u00e8tres |
| `GET` | `/api/v1/search?q=` | Recherche globale |
| `POST` | `/mcp` | Endpoint MCP (JSON-RPC 2.0) |

Authentification via header `X-API-Key`.

---

## Contribuer

Les contributions sont les bienvenues ! Consultez le guide [CONTRIBUTING.md](CONTRIBUTING.md) pour :

- Le workflow de branches et Pull Requests
- Les conventions de code
- Comment proposer une fonctionnalit\u00e9

### Branches

| Branche | R\u00f4le |
|---------|------|
| `main` | Production stable |
| `develop` | Int\u00e9gration des features |
| `feature/*` | Nouvelles fonctionnalit\u00e9s |
| `fix/*` | Corrections de bugs |
| `docs/*` | Documentation |

---

## Roadmap

- [ ] Migration stockage vers MongoDB
- [ ] Mode multi-utilisateurs
- [ ] Application mobile (React Native)
- [ ] Int\u00e9gration YouTube Analytics
- [ ] Syst\u00e8me de templates de projets
- [ ] Export PDF des statistiques
- [ ] Plugin syst\u00e8me pour extensions communautaires

---

## Auteur

**Joseph Kakou** ([@theomosis](https://youtube.com/@theomosis))

Entrepreneur tech & d\u00e9veloppeur autodidacte depuis Abidjan, C\u00f4te d'Ivoire.
Fondateur de [Tribal Enterprises](https://mosis.pro).

---

## Licence

MIT \u00a9 2025 Joseph Kakou — Tribal Enterprises SARL

Vous \u00eates libre d'utiliser, modifier et distribuer ce logiciel. Voir le fichier [LICENSE](LICENSE) pour plus de d\u00e9tails.
