# Contribuer à Tribal Flow

Merci de vouloir contribuer ! Ce guide explique comment participer au projet.

---

## Workflow Git

### Branches

```
main          ← Production stable (protégée)
  └─ develop    ← Intégration (toutes les features mergent ici)
       ├─ feature/nom-de-la-feature
       ├─ fix/description-du-bug
       └─ docs/ce-qui-change
```

- **`main`** : Code en production. On ne push jamais directement dessus. Uniquement via PR depuis `develop`.
- **`develop`** : Branche d'intégration. Toutes les features et fixes sont mergées ici via PR.
- **`feature/*`** : Pour chaque nouvelle fonctionnalité. Branché depuis `develop`.
- **`fix/*`** : Pour les corrections de bugs. Branché depuis `develop`.
- **`docs/*`** : Pour les changements de documentation uniquement.

### Créer une Pull Request

```bash
# 1. Forker le repo et cloner votre fork
git clone https://github.com/VOTRE-USERNAME/tribalflow.git
cd tribalflow

# 2. Ajouter le repo original comme remote
git remote add upstream https://github.com/blacktermi/tribalflow.git

# 3. Créer une branche depuis develop
git checkout develop
git pull upstream develop
git checkout -b feature/ma-nouvelle-feature

# 4. Coder, committer
git add .
git commit -m "feat: description de la feature"

# 5. Pousser et créer la PR
git push origin feature/ma-nouvelle-feature
# Puis ouvrir une PR vers develop sur GitHub
```

### Convention de commits

Format : `type: description courte`

| Type | Usage |
|------|-------|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `docs` | Documentation |
| `style` | Formatage, pas de changement de logique |
| `refactor` | Restructuration du code |
| `perf` | Amélioration de performance |
| `test` | Ajout ou correction de tests |
| `chore` | Tâches de maintenance |

Exemples :
```
feat: ajouter le mode sombre
fix: corriger le calcul XP lors du level-up
docs: mettre à jour les instructions d'installation
refactor: extraire la logique timer dans un module
```

---

## Standards de code

### Général
- **Indentation** : 2 espaces
- **Guillemets** : simples (`'`) en JavaScript
- **Point-virgule** : obligatoire
- **Langue** : commentaires en français, code (variables, fonctions) en anglais

### Frontend (app.js, data.js)
- Vanilla JavaScript — pas de framework
- Fonctions nommées (pas de classes sauf nécessité)
- Événements attachés via `addEventListener`

### Backend (Express)
- Routes dans `backend/routes/` (un fichier par domaine)
- Logique métier dans `backend/services/`
- Réponses JSON au format : `{ success: true, data: ... }`
- Erreurs au format : `{ success: false, error: "message" }`

### CSS
- Glassmorphism comme design system
- Variables CSS pour les couleurs et espacements
- Pas de CSS-in-JS, tout dans `styles.css`
- Classes descriptives (pas de BEM strict, mais logique)

---

## Proposer une feature

1. **Vérifier** que la feature n'est pas déjà proposée dans les Issues
2. **Ouvrir une Issue** avec le label `feature-request`
3. **Décrire** : le problème, la solution proposée, les alternatives
4. **Attendre** le feu vert avant de coder

---

## Reporter un bug

Ouvrir une Issue avec :
- **Description** du bug
- **Étapes** pour le reproduire
- **Comportement attendu** vs **comportement observé**
- **Environnement** : OS, version Node.js, version Electron

---

## Structure des données

Les données sont stockées en JSON dans `backend/data/`. Pour contribuer, respectez les schémas existants :

- `projects.json` : Projets vidéo avec cascade
- `ideas.json` : Banque d'idées
- `tasks.json` : Tâches Kanban
- `calendar.json` : Planning hebdomadaire
- `profile.json` : XP, niveau, streak, achievements
- `quests.json` : Quêtes quotidiennes
- `settings.json` : Paramètres utilisateur

> **Note** : Les fichiers `backend/data/*.json` sont dans le `.gitignore`. Ils sont générés automatiquement au premier lancement.

---

## Review & Merge

- Chaque PR doit cibler `develop` (sauf hotfix critique)
- Au moins 1 review approuvée pour merger
- Les CI checks doivent passer
- Squash merge recommandé pour garder un historique propre

---

Merci de contribuer à Tribal Flow !
