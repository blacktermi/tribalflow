# Contribuer \u00e0 Tribal Flow

Merci de vouloir contribuer ! Ce guide explique comment participer au projet.

---

## Workflow Git

### Branches

```
main          \u2190 Production stable (prot\u00e9g\u00e9e)
  \u2514\u2500 develop    \u2190 Int\u00e9gration (toutes les features mergent ici)
       \u251c\u2500 feature/nom-de-la-feature
       \u251c\u2500 fix/description-du-bug
       \u2514\u2500 docs/ce-qui-change
```

- **`main`** : Code en production. On ne push jamais directement dessus. Uniquement via PR depuis `develop`.
- **`develop`** : Branche d'int\u00e9gration. Toutes les features et fixes sont merg\u00e9es ici via PR.
- **`feature/*`** : Pour chaque nouvelle fonctionnalit\u00e9. Branch\u00e9 depuis `develop`.
- **`fix/*`** : Pour les corrections de bugs. Branch\u00e9 depuis `develop`.
- **`docs/*`** : Pour les changements de documentation uniquement.

### Cr\u00e9er une Pull Request

```bash
# 1. Forker le repo et cloner votre fork
git clone https://github.com/VOTRE-USERNAME/tribalflow.git
cd tribalflow

# 2. Ajouter le repo original comme remote
git remote add upstream https://github.com/blacktermi/tribalflow.git

# 3. Cr\u00e9er une branche depuis develop
git checkout develop
git pull upstream develop
git checkout -b feature/ma-nouvelle-feature

# 4. Coder, committer
git add .
git commit -m "feat: description de la feature"

# 5. Pousser et cr\u00e9er la PR
git push origin feature/ma-nouvelle-feature
# Puis ouvrir une PR vers develop sur GitHub
```

### Convention de commits

Format : `type: description courte`

| Type | Usage |
|------|-------|
| `feat` | Nouvelle fonctionnalit\u00e9 |
| `fix` | Correction de bug |
| `docs` | Documentation |
| `style` | Formatage, pas de changement de logique |
| `refactor` | Restructuration du code |
| `perf` | Am\u00e9lioration de performance |
| `test` | Ajout ou correction de tests |
| `chore` | T\u00e2ches de maintenance |

Exemples :
```
feat: ajouter le mode sombre
fix: corriger le calcul XP lors du level-up
docs: mettre \u00e0 jour les instructions d'installation
refactor: extraire la logique timer dans un module
```

---

## Standards de code

### G\u00e9n\u00e9ral
- **Indentation** : 2 espaces
- **Guillemets** : simples (`'`) en JavaScript
- **Point-virgule** : obligatoire
- **Langue** : commentaires en fran\u00e7ais, code (variables, fonctions) en anglais

### Frontend (app.js, data.js)
- Vanilla JavaScript — pas de framework
- Fonctions nomm\u00e9es (pas de classes sauf n\u00e9cessit\u00e9)
- \u00c9v\u00e9nements attach\u00e9s via `addEventListener`

### Backend (Express)
- Routes dans `backend/routes/` (un fichier par domaine)
- Logique m\u00e9tier dans `backend/services/`
- R\u00e9ponses JSON au format : `{ success: true, data: ... }`
- Erreurs au format : `{ success: false, error: "message" }`

### CSS
- Glassmorphism comme design system
- Variables CSS pour les couleurs et espacements
- Pas de CSS-in-JS, tout dans `styles.css`
- Classes descriptives (pas de BEM strict, mais logique)

---

## Proposer une feature

1. **V\u00e9rifier** que la feature n'est pas d\u00e9j\u00e0 propos\u00e9e dans les Issues
2. **Ouvrir une Issue** avec le label `feature-request`
3. **D\u00e9crire** : le probl\u00e8me, la solution propos\u00e9e, les alternatives
4. **Attendre** le feu vert avant de coder

---

## Reporter un bug

Ouvrir une Issue avec :
- **Description** du bug
- **\u00c9tapes** pour le reproduire
- **Comportement attendu** vs **comportement observ\u00e9**
- **Environnement** : OS, version Node.js, version Electron

---

## Structure des donn\u00e9es

Les donn\u00e9es sont stock\u00e9es en JSON dans `backend/data/`. Pour contribuer, respectez les sch\u00e9mas existants :

- `projects.json` : Projets vid\u00e9o avec cascade
- `ideas.json` : Banque d'id\u00e9es
- `tasks.json` : T\u00e2ches Kanban
- `calendar.json` : Planning hebdomadaire
- `profile.json` : XP, niveau, streak, achievements
- `quests.json` : Qu\u00eates quotidiennes
- `settings.json` : Param\u00e8tres utilisateur

> **Note** : Les fichiers `backend/data/*.json` sont dans le `.gitignore`. Ils sont g\u00e9n\u00e9r\u00e9s automatiquement au premier lancement.

---

## Review & Merge

- Chaque PR doit cibler `develop` (sauf hotfix critique)
- Au moins 1 review approuv\u00e9e pour merger
- Les CI checks doivent passer
- Squash merge recommand\u00e9 pour garder un historique propre

---

Merci de contribuer \u00e0 Tribal Flow !
