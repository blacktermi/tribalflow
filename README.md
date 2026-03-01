# Tribal Flow

**Le Content Command Center pour les créateurs ambitieux.**

Tribal Flow est un outil de productivité et de gestion de contenu conçu pour les créateurs de contenu, entrepreneurs et développeurs qui veulent structurer leur workflow et rester disciplinés.

Construit from scratch, sans framework frontend, sans CMS. Du code pur.

![Electron](https://img.shields.io/badge/Electron-33-47848F?style=flat-square&logo=electron&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.18-000000?style=flat-square&logo=express&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-Realtime-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## Pourquoi Tribal Flow ?

En tant que créateur de contenu multi-plateforme, je n'ai trouvé aucun outil qui couvre tout. Notion, trop lent. Trello, trop basique. Alors j'ai construit le mien.

Tribal Flow combine :
- **Gestion de projets vidéo** avec système de cascade multi-plateforme
- **Productivité gamifiée** avec XP, niveaux, quêtes et streaks
- **Kanban** pour les tâches au quotidien
- **Timer Pomodoro** intégré
- **Banque d'idées** pour ne jamais manquer d'inspiration
- **Intégration MCP** pour connecter l'IA à vos données réelles

---

## Fonctionnalités

### Projets & Cascade
Chaque projet vidéo génère automatiquement une **cascade de 10 contenus** :
- Vidéo YouTube longue
- 3 YouTube Shorts
- Carrousel Instagram
- Post Facebook
- Post X (Twitter)
- Post Threads
- Stories (x2)

Suivez la progression de chaque contenu : `à faire` → `en cours` → `prêt` → `publié`.

### Gamification
- **Système XP** : gagnez de l'expérience en complétant des tâches
- **Niveaux** : montez en grade au fil de votre progression
- **Quêtes quotidiennes** : objectifs journaliers avec récompenses
- **Streak** : maintenez votre série de jours productifs
- **Achievements** : débloquez des badges

### Kanban & Tâches
Tableau Kanban avec trois colonnes : `À faire`, `En cours`, `Terminé`.
Priorités (haute, moyenne, basse), dates limites, liens vers les projets.

### Timer Pomodoro
Sessions focus et pauses configurées. Historique des sessions pour suivre votre temps de travail.

### Banque d'Idées
Capturez vos idées de contenu, classez-les par pilier (education, portfolio, preuve, offres, mindset) et par potentiel.

### Calendrier
Vue hebdomadaire de vos projets planifiés.

### Intégration MCP (Model Context Protocol)
Connectez Claude AI ou tout modèle compatible MCP directement à vos données Tribal Flow. 30+ outils exposés via le protocole JSON-RPC 2.0.

---

## Architecture

```
tribal-flow/
├── main.js                  # Process principal Electron
├── preload.js               # Bridge IPC sécurisé
├── index.html               # Interface utilisateur
├── app.js                   # Logique frontend (Vanilla JS)
├── data.js                  # Utilitaires données frontend
├── styles.css               # UI Glassmorphism
├── mcp-server.js            # Serveur MCP (JSON-RPC 2.0)
│
├── backend/
│   ├── server.js            # Serveur Express.js
│   ├── config.js            # Configuration
│   ├── routes/              # 13 fichiers de routes API
│   ├── services/            # Couche de persistance
│   ├── middleware/           # Auth & gestion d'erreurs
│   ├── ws/                  # Synchronisation WebSocket
│   └── data/                # Stockage JSON
│
└── build/                   # Assets pour le build Electron
```

### Stack Technique

| Couche | Technologie |
|--------|-------------|
| **Desktop** | Electron 33 |
| **Frontend** | Vanilla JavaScript, HTML5, CSS3 |
| **Backend** | Express.js 4.18, Node.js |
| **Temps réel** | WebSocket (ws) |
| **Stockage** | JSON (prêt pour MongoDB) |
| **Sécurité** | Helmet, CORS, API Key auth |
| **IA** | MCP Protocol (JSON-RPC 2.0) |

---

## Installation

### Prérequis
- [Node.js](https://nodejs.org/) 18+
- npm ou pnpm

### Étapes

```bash
# Cloner le repo
git clone https://github.com/blacktermi/tribalflow.git
cd tribalflow

# Installer les dépendances frontend (Electron)
npm install

# Installer les dépendances backend
cd backend
npm install
cd ..

# Configurer l'environnement backend
cp backend/.env.example backend/.env
# Éditer backend/.env avec vos paramètres

# Lancer le backend
cd backend
npm run dev

# Dans un autre terminal, lancer l'app Electron
npm start
```

### Variables d'environnement

Créer un fichier `backend/.env` :

```env
PORT=3847
API_KEY=votre-cle-api-secrete
CORS_ORIGINS=*
WS_ENABLED=true
```

---

## API

Le backend expose une API REST sur `/api/v1/` :

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/health` | État du serveur |
| `GET` | `/api/v1/projects` | Liste des projets |
| `POST` | `/api/v1/projects` | Créer un projet |
| `GET` | `/api/v1/ideas` | Banque d'idées |
| `GET` | `/api/v1/tasks` | Tâches Kanban |
| `GET` | `/api/v1/calendar` | Calendrier |
| `GET` | `/api/v1/stats` | KPIs & statistiques |
| `GET` | `/api/v1/profile` | Profil (XP, niveau, streak) |
| `GET` | `/api/v1/quests` | Quêtes quotidiennes |
| `GET` | `/api/v1/settings` | Paramètres |
| `GET` | `/api/v1/search?q=` | Recherche globale |
| `POST` | `/mcp` | Endpoint MCP (JSON-RPC 2.0) |

Authentification via header `X-API-Key`.

---

## Contribuer

Les contributions sont les bienvenues ! Consultez le guide [CONTRIBUTING.md](CONTRIBUTING.md) pour :

- Le workflow de branches et Pull Requests
- Les conventions de code
- Comment proposer une fonctionnalité

### Branches

| Branche | Rôle |
|---------|------|
| `main` | Production stable |
| `develop` | Intégration des features |
| `feature/*` | Nouvelles fonctionnalités |
| `fix/*` | Corrections de bugs |
| `docs/*` | Documentation |

---

## Roadmap

- [ ] Migration stockage vers MongoDB
- [ ] Mode multi-utilisateurs
- [ ] Application mobile (React Native)
- [ ] Intégration YouTube Analytics
- [ ] Système de templates de projets
- [ ] Export PDF des statistiques
- [ ] Plugin système pour extensions communautaires

---

## Auteur

**Joseph Kakou** ([@theomosis](https://youtube.com/@theomosis))

Entrepreneur tech & développeur autodidacte depuis Abidjan, Côte d'Ivoire.
Fondateur de [Tribal Enterprises](https://mosis.pro).

---

## Licence

MIT © 2025 Joseph Kakou — Tribal Enterprises SARL

Vous êtes libre d'utiliser, modifier et distribuer ce logiciel. Voir le fichier [LICENSE](LICENSE) pour plus de détails.
