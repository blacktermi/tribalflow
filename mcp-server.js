#!/usr/bin/env node

// ============================================================================
// Tribal Flow — MCP Server (Model Context Protocol)
// Permet a Claude d'interagir avec les donnees de Tribal Flow via MCP.
//
// Protocole : JSON-RPC 2.0 over stdio (Content-Length framing)
// Dependances : AUCUNE (Node.js built-ins uniquement)
// ============================================================================

const fs = require('fs');
const path = require('path');
const os = require('os');

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const DATA_DIR = path.join(
  os.homedir(),
  'Library',
  'Application Support',
  'tribal-flow',
  'tribal-flow-data'
);

const SERVER_INFO = {
  name: 'tribal-flow-mcp',
  version: '1.0.0'
};

const PROTOCOL_VERSION = '2024-11-05';

// ---------------------------------------------------------------------------
// Cascade & Checklist Templates (identiques a l'app Electron)
// ---------------------------------------------------------------------------

const CASCADE_TEMPLATE = [
  { type: 'youtube_long', label: 'Video YouTube (15-25 min)', platform: 'youtube' },
  { type: 'short_1', label: 'Short #1 — Moment fort', platform: 'multi' },
  { type: 'short_2', label: 'Short #2 — Tip / Astuce', platform: 'multi' },
  { type: 'carrousel', label: 'Carrousel educatif', platform: 'instagram' },
  { type: 'post_fb', label: 'Post long texte', platform: 'facebook' },
  { type: 'post_x', label: 'Post X (Tweet)', platform: 'x' },
  { type: 'thread_x', label: 'Thread X', platform: 'x' },
  { type: 'post_threads', label: 'Post Threads', platform: 'threads' },
  { type: 'story_teaser', label: 'Story teaser', platform: 'instagram' },
  { type: 'story_bts', label: 'Story BTS', platform: 'instagram' }
];

const CHECKLIST_TEMPLATE = [
  { id: 'script', label: 'Script', done: false },
  { id: 'tournage', label: 'Tournage', done: false },
  { id: 'montage', label: 'Montage', done: false },
  { id: 'miniature', label: 'Miniature', done: false },
  { id: 'seo', label: 'SEO & Tags', done: false },
  { id: 'shorts', label: 'Shorts decoupes', done: false },
  { id: 'carrousel', label: 'Carrousel', done: false },
  { id: 'post_fb', label: 'Post Facebook', done: false }
];

const STATUS_LABELS = {
  a_faire: 'A faire',
  en_cours: 'En cours',
  pret: 'Pret',
  publie: 'Publie'
};

const PILLAR_LABELS = {
  education: 'Education / IA',
  portfolio: 'Portfolio',
  preuve: 'Preuve Sociale',
  offres: 'Offres & Services',
  mindset: 'Mindset'
};

const POTENTIAL_LABELS = {
  tres_fort: 'Tres fort',
  fort: 'Fort',
  moyen: 'Moyen'
};

const QUEST_TEMPLATES = [
  { title: 'Cocher 2 items de checklist', type: 'checklist', target: 2, xp: 40 },
  { title: 'Avancer un contenu cascade', type: 'cascade', target: 1, xp: 50 },
  { title: 'Ajouter une nouvelle idee', type: 'idea', target: 1, xp: 30 },
  { title: 'Creer un nouveau projet', type: 'project', target: 1, xp: 60 },
  { title: 'Publier un contenu', type: 'publish', target: 1, xp: 80 },
  { title: 'Cocher 4 items de checklist', type: 'checklist', target: 4, xp: 70 },
  { title: 'Completer 3 quetes', type: 'meta', target: 3, xp: 50 },
  { title: 'Transformer une idee en projet', type: 'idea_to_project', target: 1, xp: 60 }
];

// ---------------------------------------------------------------------------
// Utilitaires : Fichiers JSON
// ---------------------------------------------------------------------------

function loadJSON(name) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function saveJSON(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(DATA_DIR, `${name}.json`),
    JSON.stringify(data, null, 2),
    'utf-8'
  );
}

// ---------------------------------------------------------------------------
// Utilitaires : ID & Dates
// ---------------------------------------------------------------------------

function generateId() {
  return 'tf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function getCurrentWeekNumber() {
  const d = new Date();
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
}

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Utilitaires : Calculs de progression
// ---------------------------------------------------------------------------

function calculateProgress(project) {
  const cascadeTotal = project.cascade ? project.cascade.length : 7;
  const cascadeDone = project.cascade
    ? project.cascade.filter(c => c.status === 'publie').length
    : 0;

  const checklistTotal = project.checklist ? project.checklist.length : 0;
  const checklistDone = project.checklist
    ? project.checklist.filter(c => c.done).length
    : 0;

  return {
    cascadeDone,
    cascadeTotal,
    cascadePercent: cascadeTotal > 0 ? Math.round((cascadeDone / cascadeTotal) * 100) : 0,
    checklistDone,
    checklistTotal,
    checklistPercent: checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0
  };
}

function calculateStreak(projects) {
  if (!projects || !Array.isArray(projects)) return 0;
  let streak = 0;
  let weekOffset = 0;

  while (weekOffset < 53) {
    const now = new Date();
    now.setDate(now.getDate() - weekOffset * 7);
    const utc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNum = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);

    const hasPublished = projects.some(p => {
      if (p.week === weekNum && p.status === 'publie') return true;
      if (p.cascade) {
        return p.cascade.some(c => c.status === 'publie') && p.week === weekNum;
      }
      return false;
    });

    if (hasPublished) {
      streak++;
      weekOffset++;
    } else {
      break;
    }
  }

  return streak;
}

// ---------------------------------------------------------------------------
// Quest generation (mirrors app.js logic)
// ---------------------------------------------------------------------------

function ensureDailyQuests() {
  const today = getTodayISO();
  let questsData = loadJSON('quests');

  // If quests already generated for today, return them
  if (questsData && questsData.date === today) {
    return questsData;
  }

  // Generate new daily quests: pick 4 random from templates
  const shuffled = [...QUEST_TEMPLATES].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, 4);

  questsData = {
    date: today,
    items: picked.map((q, i) => ({
      id: 'quest-' + i,
      title: q.title,
      type: q.type,
      target: q.target,
      xp: q.xp,
      progress: 0,
      done: false
    })),
    bonusCompleted: false
  };

  // Update streak in profile
  const profile = loadJSON('profile') || { xp: 0, level: 1, streak: 0, lastQuestDate: null, achievements: [], totalQuests: 0 };
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (profile.lastQuestDate !== yesterday && profile.lastQuestDate !== today) {
    profile.streak = 0;
  }

  saveJSON('quests', questsData);
  saveJSON('profile', profile);

  return questsData;
}

// ---------------------------------------------------------------------------
// Helper HTTP reutilisable pour appeler le backend
// ---------------------------------------------------------------------------

function backendHttpRequest(method, path, body = null) {
  const http = require('http');
  return new Promise((resolve) => {
    const payload = body ? JSON.stringify(body) : null;
    const reqOptions = {
      hostname: 'localhost',
      port: 3847,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': 'tribal-flow-dev-key-2026',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
      }
    };
    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve({ ok: true, status: res.statusCode, data: JSON.parse(data) }); }
        catch { resolve({ ok: true, status: res.statusCode, data: null }); }
      });
    });
    req.on('error', (e) => resolve({ ok: false, error: e.message }));
    req.setTimeout(120000, () => { req.destroy(); resolve({ ok: false, error: 'Timeout 120s' }); });
    if (payload) req.write(payload);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Definition des outils MCP
// ---------------------------------------------------------------------------

const TOOLS_LIST = [
  {
    name: 'get_projects',
    description: 'Liste tous les projets video avec leur statut, progression cascade et checklist. Retourne un tableau de projets avec leurs metadonnees.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'get_project',
    description: 'Retourne les details complets d\'un projet par son ID : cascade (10 contenus derives), checklist (8 etapes de production), notes et metadonnees.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Identifiant unique du projet (ex: tf-m4abc12-xz9k3w2)'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'create_project',
    description: 'Cree un nouveau projet video pilier avec cascade automatique (10 contenus derives : YouTube long, 2 shorts, carrousel, post FB, post X, thread X, post Threads, 2 stories) et checklist de production (8 etapes).',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Titre du projet video'
        },
        pillar: {
          type: 'string',
          description: 'Pilier de contenu',
          enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset']
        },
        weekNumber: {
          type: 'number',
          description: 'Numero de semaine (1-53). Par defaut : semaine courante'
        },
        notes: {
          type: 'string',
          description: 'Notes additionnelles pour le projet'
        }
      },
      required: ['title', 'pillar']
    }
  },
  {
    name: 'update_project_status',
    description: 'Met a jour le statut d\'un element de la cascade d\'un projet. L\'index cascade correspond a la position dans le tableau (0 = YouTube long, 1 = Short #1, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'Identifiant unique du projet'
        },
        cascadeIndex: {
          type: 'number',
          description: 'Index de l\'element cascade (0-9). 0=YouTube long, 1=Short #1, 2=Short #2, 3=Carrousel, 4=Post FB, 5=Post X, 6=Thread X, 7=Post Threads, 8=Story teaser, 9=Story BTS'
        },
        status: {
          type: 'string',
          description: 'Nouveau statut',
          enum: ['a_faire', 'en_cours', 'pret', 'publie']
        }
      },
      required: ['projectId', 'cascadeIndex', 'status']
    }
  },
  {
    name: 'get_ideas',
    description: 'Liste toutes les idees de contenu. Filtrable par pilier et/ou par statut d\'utilisation (unused_only=true pour n\'afficher que les idees disponibles).',
    inputSchema: {
      type: 'object',
      properties: {
        pillar: {
          type: 'string',
          description: 'Filtrer par pilier',
          enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset']
        },
        unused_only: {
          type: 'boolean',
          description: 'Si true, ne retourne que les idees non utilisees (disponibles pour un nouveau projet)'
        }
      },
      required: []
    }
  },
  {
    name: 'create_idea',
    description: 'Ajoute une nouvelle idee a la banque d\'idees de contenu.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Titre de l\'idee'
        },
        pillar: {
          type: 'string',
          description: 'Pilier de contenu',
          enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset']
        },
        format: {
          type: 'string',
          description: 'Format du contenu (ex: Tutoriel, Comparatif, Challenge, Review, Live coding, etc.)'
        },
        potential: {
          type: 'string',
          description: 'Potentiel viral',
          enum: ['tres_fort', 'fort', 'moyen']
        },
        category: {
          type: 'string',
          description: 'Categorie de contenu',
          enum: ['long', 'short']
        }
      },
      required: ['title', 'pillar']
    }
  },
  {
    name: 'get_stats',
    description: 'Retourne les KPIs et statistiques actuelles : nombre de projets, publications, streak de semaines consecutives, repartition par pilier, audience et progression gamification (niveau, XP).',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'get_quests',
    description: 'Retourne les quetes quotidiennes du jour avec leur progression. Les quetes sont regenerees chaque jour (4 quetes aleatoires parmi 8 templates). Inclut les infos de profil (niveau, XP, streak).',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'complete_quest',
    description: 'Marque une quete quotidienne comme completee et attribue les XP au profil. Si toutes les quetes du jour sont completees, un bonus de +200 XP est accorde.',
    inputSchema: {
      type: 'object',
      properties: {
        questId: {
          type: 'string',
          description: 'Identifiant de la quete (ex: quest-0, quest-1, quest-2, quest-3)'
        }
      },
      required: ['questId']
    }
  },
  {
    name: 'search_content',
    description: 'Recherche dans les projets et idees par mot-cle. Cherche dans les titres, notes, formats, piliers et statuts.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Mot-cle de recherche'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'generate_script',
    description: 'Genere un script video via OpenRouter API pour un projet donne. Supporte 5 plateformes : youtube_long, youtube_short, tiktok, instagram_reel, facebook_short. Le script est sauvegarde dans le projet et l\'item "Script" de la checklist est auto-coche.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'Identifiant du projet (ex: tf-m4abc12-xz9k3w2)'
        },
        platform: {
          type: 'string',
          enum: ['youtube_long', 'youtube_short', 'tiktok', 'instagram_reel', 'facebook_short'],
          description: 'Plateforme cible pour le script'
        },
        model: {
          type: 'string',
          description: 'Modele LLM a utiliser (ex: anthropic/claude-sonnet-4). Optionnel, utilise le modele par defaut si non specifie.'
        }
      },
      required: ['projectId', 'platform']
    }
  },
  {
    name: 'update_project',
    description: 'Met a jour les metadonnees d\'un projet (titre, notes, pilier).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Identifiant du projet' },
        title: { type: 'string', description: 'Nouveau titre' },
        notes: { type: 'string', description: 'Nouvelles notes' },
        pillar: { type: 'string', description: 'Nouveau pilier', enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset'] }
      },
      required: ['id']
    }
  },
  {
    name: 'delete_project',
    description: 'Supprime un projet par son ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Identifiant du projet a supprimer' }
      },
      required: ['id']
    }
  },
  {
    name: 'toggle_checklist',
    description: 'Coche ou decoche un item de la checklist de production d\'un projet.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Identifiant du projet' },
        checklistId: { type: 'string', description: 'Identifiant de l\'item checklist' },
        done: { type: 'boolean', description: 'true pour cocher, false pour decocher' }
      },
      required: ['projectId', 'checklistId', 'done']
    }
  },
  {
    name: 'delete_idea',
    description: 'Supprime une idee de la banque d\'idees par son ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Identifiant de l\'idee a supprimer' }
      },
      required: ['id']
    }
  },
  {
    name: 'get_tasks',
    description: 'Liste toutes les taches du kanban. Filtrable par statut (a_faire, en_cours, termine) et par priorite (haute, moyenne, basse).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Filtrer par statut', enum: ['a_faire', 'en_cours', 'termine'] },
        priority: { type: 'string', description: 'Filtrer par priorite', enum: ['haute', 'moyenne', 'basse'] }
      },
      required: []
    }
  },
  {
    name: 'create_task',
    description: 'Cree une nouvelle tache dans le kanban. Par defaut dans la colonne "A faire" avec priorite "moyenne".',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Titre de la tache' },
        description: { type: 'string', description: 'Description detaillee' },
        status: { type: 'string', description: 'Colonne kanban', enum: ['a_faire', 'en_cours', 'termine'] },
        priority: { type: 'string', description: 'Priorite', enum: ['haute', 'moyenne', 'basse'] },
        dueDate: { type: 'string', description: 'Date d\'echeance (ISO format: YYYY-MM-DD)' },
        projectId: { type: 'string', description: 'ID du projet lie (optionnel)' }
      },
      required: ['title']
    }
  },
  {
    name: 'update_task',
    description: 'Met a jour une tache existante (titre, statut, priorite, description, echeance, projet lie).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Identifiant de la tache' },
        title: { type: 'string', description: 'Nouveau titre' },
        description: { type: 'string', description: 'Nouvelle description' },
        status: { type: 'string', description: 'Nouveau statut (deplace dans le kanban)', enum: ['a_faire', 'en_cours', 'termine'] },
        priority: { type: 'string', description: 'Nouvelle priorite', enum: ['haute', 'moyenne', 'basse'] },
        dueDate: { type: 'string', description: 'Nouvelle echeance (ISO: YYYY-MM-DD ou null pour retirer)' },
        projectId: { type: 'string', description: 'Nouveau projet lie (ou null pour retirer)' }
      },
      required: ['id']
    }
  },
  {
    name: 'delete_task',
    description: 'Supprime une tache du kanban par son ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Identifiant de la tache a supprimer' }
      },
      required: ['id']
    }
  },
  {
    name: 'get_timer_sessions',
    description: 'Liste les sessions de timer/pomodoro enregistrees. Retourne les sessions avec duree, date et tache associee.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Nombre maximum de sessions a retourner (defaut: 50)' }
      },
      required: []
    }
  },
  {
    name: 'create_timer_session',
    description: 'Enregistre une session de timer/pomodoro completee.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'ID de la tache associee (optionnel)' },
        duration: { type: 'number', description: 'Duree en secondes' },
        type: { type: 'string', description: 'Type de session', enum: ['focus', 'break'] }
      },
      required: ['duration']
    }
  },
  {
    name: 'generate_thumbnail',
    description: 'Genere une miniature/image via l\'API Fal.ai (Seedream ou Nano Banana Pro). Necessite la cle API Fal.ai dans les settings.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Description de l\'image a generer' },
        projectId: { type: 'string', description: 'ID du projet pour sauvegarder la miniature (optionnel)' },
        model: { type: 'string', description: 'Modele de generation', enum: ['seedream', 'nano-banana-pro'] },
        aspectRatio: { type: 'string', description: 'Ratio d\'aspect', enum: ['16:9', '9:16', '1:1', '4:3', '3:4'] }
      },
      required: ['prompt']
    }
  },
  {
    name: 'sync_youtube',
    description: 'Synchronise les videos YouTube pour un projet. Recupere les vues, likes et commentaires depuis l\'API YouTube.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'ID du projet a synchroniser avec YouTube' }
      },
      required: ['projectId']
    }
  },
  {
    name: 'get_calendar',
    description: 'Retourne les donnees du calendrier de la semaine en cours avec les projets et contenus cascade planifies.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'get_profile',
    description: 'Retourne le profil utilisateur avec XP, niveau, streak, achievements et statistiques de gamification.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'add_xp',
    description: 'Ajoute des points d\'experience (XP) au profil utilisateur. Gere automatiquement le level-up.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number', description: 'Quantite de XP a ajouter' },
        reason: { type: 'string', description: 'Raison du gain d\'XP (pour le log)' }
      },
      required: ['amount']
    }
  },
  {
    name: 'get_settings',
    description: 'Retourne les parametres actuels de l\'application (objectifs KPI, cles API, modeles par defaut).',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'update_settings',
    description: 'Met a jour les parametres de l\'application. Peut modifier les objectifs KPI, les cles API, etc.',
    inputSchema: {
      type: 'object',
      properties: {
        goals: { type: 'object', description: 'Objectifs KPI: {youtube, instagram, tiktok, facebook, x, threads}' },
        name: { type: 'string', description: 'Nom de l\'utilisateur' },
        openrouterApiKey: { type: 'string', description: 'Cle API OpenRouter' },
        openrouterDefaultModel: { type: 'string', description: 'Modele LLM par defaut' },
        falApiKey: { type: 'string', description: 'Cle API Fal.ai' },
        youtubeApiKey: { type: 'string', description: 'Cle API YouTube' },
        youtubeChannelId: { type: 'string', description: 'ID de la chaine YouTube' }
      },
      required: []
    }
  }
];

// ---------------------------------------------------------------------------
// Execution des outils
// ---------------------------------------------------------------------------

async function executeTool(toolName, args) {
  switch (toolName) {

    // -----------------------------------------------------------------------
    // 1. get_projects
    // -----------------------------------------------------------------------
    case 'get_projects': {
      const projects = loadJSON('projects') || [];
      return projects.map(p => ({
        id: p.id,
        title: p.title,
        pillar: p.pillar,
        pillarLabel: PILLAR_LABELS[p.pillar] || p.pillar,
        week: p.week,
        status: p.status,
        statusLabel: STATUS_LABELS[p.status] || p.status,
        progress: calculateProgress(p),
        createdAt: p.createdAt,
        publishedAt: p.publishedAt
      }));
    }

    // -----------------------------------------------------------------------
    // 2. get_project
    // -----------------------------------------------------------------------
    case 'get_project': {
      if (!args.id) {
        return { error: 'Le parametre "id" est requis' };
      }

      const projects = loadJSON('projects') || [];
      const project = projects.find(p => p.id === args.id);

      if (!project) {
        return { error: `Projet introuvable : ${args.id}` };
      }

      return {
        ...project,
        pillarLabel: PILLAR_LABELS[project.pillar] || project.pillar,
        statusLabel: STATUS_LABELS[project.status] || project.status,
        progress: calculateProgress(project),
        cascade: (project.cascade || []).map((c, idx) => ({
          ...c,
          index: idx,
          statusLabel: STATUS_LABELS[c.status] || c.status
        }))
      };
    }

    // -----------------------------------------------------------------------
    // 3. create_project
    // -----------------------------------------------------------------------
    case 'create_project': {
      if (!args.title || !args.pillar) {
        return { error: 'Les parametres "title" et "pillar" sont requis' };
      }

      const validPillars = ['education', 'portfolio', 'preuve', 'offres', 'mindset'];
      if (!validPillars.includes(args.pillar)) {
        return { error: `Pilier invalide : ${args.pillar}. Valeurs possibles : ${validPillars.join(', ')}` };
      }

      const cascade = CASCADE_TEMPLATE.map((tpl, idx) => ({
        id: generateId(),
        type: tpl.type,
        label: tpl.label,
        platform: tpl.platform,
        status: 'a_faire',
        order: idx
      }));

      const checklist = CHECKLIST_TEMPLATE.map(tpl => ({
        id: tpl.id + '-' + generateId(),
        label: tpl.label,
        done: false
      }));

      const project = {
        id: generateId(),
        title: args.title,
        pillar: args.pillar,
        week: parseInt(args.weekNumber) || getCurrentWeekNumber(),
        notes: args.notes || '',
        status: 'a_faire',
        cascade,
        checklist,
        ideaId: null,
        createdAt: new Date().toISOString(),
        publishedAt: null
      };

      const projects = loadJSON('projects') || [];
      projects.push(project);
      saveJSON('projects', projects);

      return {
        message: `Projet "${project.title}" cree avec succes`,
        project: {
          id: project.id,
          title: project.title,
          pillar: project.pillar,
          pillarLabel: PILLAR_LABELS[project.pillar],
          week: project.week,
          status: project.status,
          cascadeItems: cascade.length,
          checklistItems: checklist.length,
          progress: calculateProgress(project),
          createdAt: project.createdAt
        }
      };
    }

    // -----------------------------------------------------------------------
    // 4. update_project_status
    // -----------------------------------------------------------------------
    case 'update_project_status': {
      if (!args.projectId) {
        return { error: 'Le parametre "projectId" est requis' };
      }
      if (args.cascadeIndex === undefined || args.cascadeIndex === null) {
        return { error: 'Le parametre "cascadeIndex" est requis (0-9)' };
      }
      if (!args.status) {
        return { error: 'Le parametre "status" est requis (a_faire, en_cours, pret, publie)' };
      }

      const validStatuses = ['a_faire', 'en_cours', 'pret', 'publie'];
      if (!validStatuses.includes(args.status)) {
        return { error: `Statut invalide : ${args.status}. Valeurs possibles : ${validStatuses.join(', ')}` };
      }

      const projects = loadJSON('projects') || [];
      const project = projects.find(p => p.id === args.projectId);

      if (!project) {
        return { error: `Projet introuvable : ${args.projectId}` };
      }

      const idx = parseInt(args.cascadeIndex);
      if (isNaN(idx) || idx < 0 || !project.cascade || idx >= project.cascade.length) {
        return { error: `Index cascade invalide : ${args.cascadeIndex}. Doit etre entre 0 et ${(project.cascade || []).length - 1}` };
      }

      const previousStatus = project.cascade[idx].status;
      project.cascade[idx].status = args.status;

      // Recalcul du statut global du projet
      const allPublished = project.cascade.every(c => c.status === 'publie');
      const anyEnCours = project.cascade.some(c => c.status === 'en_cours');
      const anyPret = project.cascade.some(c => c.status === 'pret');
      const anyPublished = project.cascade.some(c => c.status === 'publie');

      if (allPublished) {
        project.status = 'publie';
        if (!project.publishedAt) {
          project.publishedAt = new Date().toISOString();
        }
      } else if (anyPublished || anyPret) {
        project.status = 'pret';
      } else if (anyEnCours) {
        project.status = 'en_cours';
      } else {
        project.status = 'a_faire';
      }

      saveJSON('projects', projects);

      return {
        message: `Cascade "${project.cascade[idx].label}" : ${STATUS_LABELS[previousStatus]} -> ${STATUS_LABELS[args.status]}`,
        project: {
          id: project.id,
          title: project.title,
          status: project.status,
          statusLabel: STATUS_LABELS[project.status],
          progress: calculateProgress(project)
        },
        updatedItem: {
          index: idx,
          label: project.cascade[idx].label,
          previousStatus,
          newStatus: args.status
        }
      };
    }

    // -----------------------------------------------------------------------
    // 5. get_ideas
    // -----------------------------------------------------------------------
    case 'get_ideas': {
      let ideas = loadJSON('ideas') || [];

      if (args.pillar) {
        ideas = ideas.filter(i => i.pillar === args.pillar);
      }

      if (args.unused_only === true) {
        ideas = ideas.filter(i => !i.used);
      }

      return ideas.map(i => ({
        id: i.id,
        title: i.title,
        pillar: i.pillar,
        pillarLabel: PILLAR_LABELS[i.pillar] || i.pillar,
        format: i.format || '',
        potential: i.potential || 'moyen',
        potentialLabel: POTENTIAL_LABELS[i.potential] || POTENTIAL_LABELS['moyen'],
        used: !!i.used,
        category: i.category || 'long'
      }));
    }

    // -----------------------------------------------------------------------
    // 6. create_idea
    // -----------------------------------------------------------------------
    case 'create_idea': {
      if (!args.title || !args.pillar) {
        return { error: 'Les parametres "title" et "pillar" sont requis' };
      }

      const validPillars = ['education', 'portfolio', 'preuve', 'offres', 'mindset'];
      if (!validPillars.includes(args.pillar)) {
        return { error: `Pilier invalide : ${args.pillar}. Valeurs possibles : ${validPillars.join(', ')}` };
      }

      if (args.potential) {
        const validPotentials = ['tres_fort', 'fort', 'moyen'];
        if (!validPotentials.includes(args.potential)) {
          return { error: `Potentiel invalide : ${args.potential}. Valeurs possibles : ${validPotentials.join(', ')}` };
        }
      }

      if (args.category) {
        const validCategories = ['long', 'short'];
        if (!validCategories.includes(args.category)) {
          return { error: `Categorie invalide : ${args.category}. Valeurs possibles : long, short` };
        }
      }

      const idea = {
        id: generateId(),
        title: args.title,
        pillar: args.pillar,
        format: args.format || '',
        potential: args.potential || 'moyen',
        used: false,
        category: args.category || 'long'
      };

      const ideas = loadJSON('ideas') || [];
      ideas.push(idea);
      saveJSON('ideas', ideas);

      return {
        message: `Idee "${idea.title}" ajoutee avec succes`,
        idea: {
          ...idea,
          pillarLabel: PILLAR_LABELS[idea.pillar],
          potentialLabel: POTENTIAL_LABELS[idea.potential]
        }
      };
    }

    // -----------------------------------------------------------------------
    // 7. get_stats
    // -----------------------------------------------------------------------
    case 'get_stats': {
      const stats = loadJSON('stats') || { youtube: 0, instagram: 0, tiktok: 0, facebook: 0, x: 0, threads: 0 };
      const projects = loadJSON('projects') || [];
      const ideas = loadJSON('ideas') || [];
      const profile = loadJSON('profile') || { level: 1, xp: 0, streak: 0, totalQuests: 0 };
      const settings = loadJSON('settings') || {};

      const projectCount = projects.length;
      const publishedCount = projects.filter(p => p.status === 'publie').length;
      const readyCount = projects.filter(p => p.status === 'pret').length;
      const enCoursCount = projects.filter(p => p.status === 'en_cours').length;
      const streak = calculateStreak(projects);

      // Repartition par pilier
      const pillarDistribution = {};
      for (const key of Object.keys(PILLAR_LABELS)) {
        const count = projects.filter(p => p.pillar === key).length;
        pillarDistribution[key] = {
          label: PILLAR_LABELS[key],
          count,
          percent: projectCount > 0 ? Math.round((count / projectCount) * 100) : 0
        };
      }

      // Total contenus cascade publies
      let totalCascadePublished = 0;
      projects.forEach(p => {
        if (p.cascade) {
          totalCascadePublished += p.cascade.filter(c => c.status === 'publie').length;
        }
      });

      return {
        audience: stats,
        goals: settings.goals || { youtube: 1000, instagram: 5000, tiktok: 1000, facebook: 2000, x: 1000, threads: 1000 },
        productivity: {
          totalProjects: projectCount,
          published: publishedCount,
          ready: readyCount,
          inProgress: enCoursCount,
          totalCascadePublished,
          totalIdeas: ideas.length,
          unusedIdeas: ideas.filter(i => !i.used).length
        },
        pillarDistribution,
        streak,
        gamification: {
          level: profile.level || 1,
          xp: profile.xp || 0,
          streak: profile.streak || 0,
          totalQuests: profile.totalQuests || 0
        }
      };
    }

    // -----------------------------------------------------------------------
    // 8. get_quests
    // -----------------------------------------------------------------------
    case 'get_quests': {
      const questsData = ensureDailyQuests();
      const profile = loadJSON('profile') || { level: 1, xp: 0, streak: 0, totalQuests: 0 };

      return {
        date: questsData.date,
        quests: (questsData.items || []).map(q => ({
          id: q.id,
          title: q.title,
          type: q.type,
          xp: q.xp,
          target: q.target,
          progress: q.progress || 0,
          done: !!q.done
        })),
        bonusCompleted: !!questsData.bonusCompleted,
        bonusXP: 200,
        profile: {
          level: profile.level || 1,
          xp: profile.xp || 0,
          streak: profile.streak || 0,
          totalQuests: profile.totalQuests || 0
        }
      };
    }

    // -----------------------------------------------------------------------
    // 9. complete_quest
    // -----------------------------------------------------------------------
    case 'complete_quest': {
      if (!args.questId) {
        return { error: 'Le parametre "questId" est requis' };
      }

      const questsData = ensureDailyQuests();
      const quest = (questsData.items || []).find(q => q.id === args.questId);

      if (!quest) {
        return { error: `Quete introuvable : ${args.questId}. IDs disponibles : ${(questsData.items || []).map(q => q.id).join(', ')}` };
      }

      if (quest.done) {
        return { error: `Quete deja completee : "${quest.title}"` };
      }

      // Mark quest as done
      quest.done = true;
      quest.progress = quest.target;

      // Award XP
      const profile = loadJSON('profile') || { xp: 0, level: 1, streak: 0, lastQuestDate: null, achievements: [], totalQuests: 0 };
      const xpReward = quest.xp || 50;
      profile.xp = (profile.xp || 0) + xpReward;
      profile.totalQuests = (profile.totalQuests || 0) + 1;

      // Level up check (100 XP per level)
      const xpPerLevel = 100;
      while (profile.xp >= (profile.level || 1) * xpPerLevel) {
        profile.xp -= (profile.level || 1) * xpPerLevel;
        profile.level = (profile.level || 1) + 1;
      }

      // Check bonus: all quests completed
      let bonusXp = 0;
      const allDone = (questsData.items || []).every(q => q.done);
      if (allDone && !questsData.bonusCompleted) {
        questsData.bonusCompleted = true;
        bonusXp = 200;
        profile.xp += bonusXp;
        profile.lastQuestDate = questsData.date;
        profile.streak = (profile.streak || 0) + 1;

        // Re-check level up after bonus
        while (profile.xp >= (profile.level || 1) * xpPerLevel) {
          profile.xp -= (profile.level || 1) * xpPerLevel;
          profile.level = (profile.level || 1) + 1;
        }
      }

      saveJSON('quests', questsData);
      saveJSON('profile', profile);

      return {
        message: `Quete "${quest.title}" completee ! +${xpReward} XP${bonusXp > 0 ? ` + ${bonusXp} XP bonus (toutes les quetes completees !)` : ''}`,
        quest: {
          id: quest.id,
          title: quest.title,
          xp: xpReward
        },
        profile: {
          level: profile.level,
          xp: profile.xp,
          streak: profile.streak,
          totalQuests: profile.totalQuests
        },
        allQuestsCompleted: allDone,
        bonusXp
      };
    }

    // -----------------------------------------------------------------------
    // 10. search_content
    // -----------------------------------------------------------------------
    case 'search_content': {
      if (!args.query) {
        return { error: 'Le parametre "query" est requis' };
      }

      const query = args.query.toLowerCase().trim();
      const projects = loadJSON('projects') || [];
      const ideas = loadJSON('ideas') || [];

      const matchingProjects = projects.filter(p => {
        const searchable = [
          p.title,
          p.pillar,
          PILLAR_LABELS[p.pillar],
          p.notes,
          p.status,
          STATUS_LABELS[p.status]
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchable.includes(query);
      }).map(p => ({
        type: 'project',
        id: p.id,
        title: p.title,
        pillar: p.pillar,
        pillarLabel: PILLAR_LABELS[p.pillar] || p.pillar,
        week: p.week,
        status: p.status,
        statusLabel: STATUS_LABELS[p.status] || p.status,
        progress: calculateProgress(p)
      }));

      const matchingIdeas = ideas.filter(i => {
        const searchable = [
          i.title,
          i.pillar,
          PILLAR_LABELS[i.pillar],
          i.format,
          i.potential,
          POTENTIAL_LABELS[i.potential],
          i.category
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchable.includes(query);
      }).map(i => ({
        type: 'idea',
        id: i.id,
        title: i.title,
        pillar: i.pillar,
        pillarLabel: PILLAR_LABELS[i.pillar] || i.pillar,
        format: i.format,
        potential: i.potential,
        potentialLabel: POTENTIAL_LABELS[i.potential] || i.potential,
        used: i.used,
        category: i.category
      }));

      return {
        query: args.query,
        totalResults: matchingProjects.length + matchingIdeas.length,
        projects: matchingProjects,
        ideas: matchingIdeas
      };
    }

    // -----------------------------------------------------------------------
    // 11. generate_script — Delegue au backend HTTP
    // -----------------------------------------------------------------------
    case 'generate_script': {
      const { projectId, platform, model } = args;
      if (!projectId || !platform) return { error: 'projectId et platform sont requis' };
      const result = await backendHttpRequest('POST', '/api/v1/scripts/generate', { projectId, platform, model });
      if (!result.ok) return { error: `Backend inaccessible : ${result.error}. Assurez-vous que le serveur est lance.` };
      if (result.data && result.data.success) {
        const s = result.data.data;
        return { message: `Script genere avec succes pour ${s.platformLabel}`, scriptId: s.id, platform: s.platformLabel, model: s.model, tokenCount: s.tokenCount, preview: s.content.substring(0, 500) + (s.content.length > 500 ? '...' : '') };
      }
      return { error: result.data?.error || 'Erreur lors de la generation' };
    }

    // -----------------------------------------------------------------------
    // 12. update_project
    // -----------------------------------------------------------------------
    case 'update_project': {
      if (!args.id) return { error: 'Le parametre "id" est requis' };
      const projects = loadJSON('projects') || [];
      const project = projects.find(p => p.id === args.id);
      if (!project) return { error: `Projet introuvable : ${args.id}` };
      if (args.title) project.title = args.title;
      if (args.notes !== undefined) project.notes = args.notes;
      if (args.pillar) {
        const validPillars = ['education', 'portfolio', 'preuve', 'offres', 'mindset'];
        if (!validPillars.includes(args.pillar)) return { error: `Pilier invalide : ${args.pillar}` };
        project.pillar = args.pillar;
      }
      saveJSON('projects', projects);
      return { message: `Projet "${project.title}" mis a jour`, project: { id: project.id, title: project.title, pillar: project.pillar, notes: project.notes } };
    }

    // -----------------------------------------------------------------------
    // 13. delete_project
    // -----------------------------------------------------------------------
    case 'delete_project': {
      if (!args.id) return { error: 'Le parametre "id" est requis' };
      let projects = loadJSON('projects') || [];
      const idx = projects.findIndex(p => p.id === args.id);
      if (idx === -1) return { error: `Projet introuvable : ${args.id}` };
      const removed = projects.splice(idx, 1)[0];
      saveJSON('projects', projects);
      return { message: `Projet "${removed.title}" supprime` };
    }

    // -----------------------------------------------------------------------
    // 14. toggle_checklist
    // -----------------------------------------------------------------------
    case 'toggle_checklist': {
      if (!args.projectId || !args.checklistId || args.done === undefined) return { error: 'projectId, checklistId et done sont requis' };
      const projects = loadJSON('projects') || [];
      const project = projects.find(p => p.id === args.projectId);
      if (!project) return { error: `Projet introuvable : ${args.projectId}` };
      const item = (project.checklist || []).find(c => c.id === args.checklistId);
      if (!item) return { error: `Item checklist introuvable : ${args.checklistId}` };
      item.done = !!args.done;
      saveJSON('projects', projects);
      return { message: `Checklist "${item.label}" ${item.done ? 'cochee' : 'decochee'}`, project: { id: project.id, title: project.title, progress: calculateProgress(project) } };
    }

    // -----------------------------------------------------------------------
    // 15. delete_idea
    // -----------------------------------------------------------------------
    case 'delete_idea': {
      if (!args.id) return { error: 'Le parametre "id" est requis' };
      let ideas = loadJSON('ideas') || [];
      const idx = ideas.findIndex(i => i.id === args.id);
      if (idx === -1) return { error: `Idee introuvable : ${args.id}` };
      const removed = ideas.splice(idx, 1)[0];
      saveJSON('ideas', ideas);
      return { message: `Idee "${removed.title}" supprimee` };
    }

    // -----------------------------------------------------------------------
    // 16. get_tasks
    // -----------------------------------------------------------------------
    case 'get_tasks': {
      let tasks = loadJSON('tasks') || [];
      if (args.status) tasks = tasks.filter(t => t.status === args.status);
      if (args.priority) tasks = tasks.filter(t => t.priority === args.priority);
      return { total: tasks.length, tasks: tasks.map(t => ({ id: t.id, title: t.title, description: t.description || '', status: t.status, priority: t.priority, dueDate: t.dueDate, projectId: t.projectId, totalFocusTime: t.totalFocusTime || 0, createdAt: t.createdAt })) };
    }

    // -----------------------------------------------------------------------
    // 17. create_task
    // -----------------------------------------------------------------------
    case 'create_task': {
      if (!args.title) return { error: 'Le parametre "title" est requis' };
      const task = {
        id: generateId(),
        title: args.title,
        description: args.description || '',
        status: args.status || 'a_faire',
        priority: args.priority || 'moyenne',
        dueDate: args.dueDate ? new Date(args.dueDate).toISOString() : null,
        projectId: args.projectId || null,
        totalFocusTime: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedAt: null
      };
      const tasks = loadJSON('tasks') || [];
      tasks.push(task);
      saveJSON('tasks', tasks);
      return { message: `Tache "${task.title}" creee`, task };
    }

    // -----------------------------------------------------------------------
    // 18. update_task
    // -----------------------------------------------------------------------
    case 'update_task': {
      if (!args.id) return { error: 'Le parametre "id" est requis' };
      const tasks = loadJSON('tasks') || [];
      const task = tasks.find(t => t.id === args.id);
      if (!task) return { error: `Tache introuvable : ${args.id}` };
      if (args.title) task.title = args.title;
      if (args.description !== undefined) task.description = args.description;
      if (args.status) {
        task.status = args.status;
        if (args.status === 'termine' && !task.completedAt) task.completedAt = new Date().toISOString();
      }
      if (args.priority) task.priority = args.priority;
      if (args.dueDate !== undefined) task.dueDate = args.dueDate ? new Date(args.dueDate).toISOString() : null;
      if (args.projectId !== undefined) task.projectId = args.projectId || null;
      task.updatedAt = new Date().toISOString();
      saveJSON('tasks', tasks);
      return { message: `Tache "${task.title}" mise a jour`, task };
    }

    // -----------------------------------------------------------------------
    // 19. delete_task
    // -----------------------------------------------------------------------
    case 'delete_task': {
      if (!args.id) return { error: 'Le parametre "id" est requis' };
      let tasks = loadJSON('tasks') || [];
      const idx = tasks.findIndex(t => t.id === args.id);
      if (idx === -1) return { error: `Tache introuvable : ${args.id}` };
      const removed = tasks.splice(idx, 1)[0];
      saveJSON('tasks', tasks);
      return { message: `Tache "${removed.title}" supprimee` };
    }

    // -----------------------------------------------------------------------
    // 20. get_timer_sessions
    // -----------------------------------------------------------------------
    case 'get_timer_sessions': {
      let sessions = loadJSON('timerSessions') || [];
      const limit = args.limit || 50;
      sessions = sessions.slice(-limit).reverse();
      return { total: sessions.length, sessions };
    }

    // -----------------------------------------------------------------------
    // 21. create_timer_session
    // -----------------------------------------------------------------------
    case 'create_timer_session': {
      if (!args.duration) return { error: 'Le parametre "duration" est requis (en secondes)' };
      const session = {
        id: generateId(),
        taskId: args.taskId || null,
        duration: args.duration,
        type: args.type || 'focus',
        startedAt: new Date(Date.now() - args.duration * 1000).toISOString(),
        completedAt: new Date().toISOString()
      };
      const sessions = loadJSON('timerSessions') || [];
      sessions.push(session);
      saveJSON('timerSessions', sessions);
      // If linked to a task, add focus time
      if (args.taskId && args.type !== 'break') {
        const tasks = loadJSON('tasks') || [];
        const task = tasks.find(t => t.id === args.taskId);
        if (task) {
          task.totalFocusTime = (task.totalFocusTime || 0) + args.duration;
          saveJSON('tasks', tasks);
        }
      }
      return { message: `Session de ${Math.round(args.duration / 60)} minutes enregistree`, session };
    }

    // -----------------------------------------------------------------------
    // 22. generate_thumbnail — Delegue au backend HTTP
    // -----------------------------------------------------------------------
    case 'generate_thumbnail': {
      if (!args.prompt) return { error: 'Le parametre "prompt" est requis' };
      const result = await backendHttpRequest('POST', '/api/v1/thumbnails/generate', {
        prompt: args.prompt,
        projectId: args.projectId || null,
        model: args.model || 'seedream',
        aspectRatio: args.aspectRatio || '16:9'
      });
      if (!result.ok) return { error: `Backend inaccessible : ${result.error}` };
      if (result.data && result.data.success) {
        const t = result.data.data;
        return { message: 'Miniature generee avec succes', imageUrl: t.url, model: t.model, prompt: t.prompt };
      }
      return { error: result.data?.error || 'Erreur generation miniature' };
    }

    // -----------------------------------------------------------------------
    // 23. sync_youtube — Delegue au backend HTTP
    // -----------------------------------------------------------------------
    case 'sync_youtube': {
      if (!args.projectId) return { error: 'Le parametre "projectId" est requis' };
      const result = await backendHttpRequest('POST', '/api/v1/youtube/sync-project', { projectId: args.projectId });
      if (!result.ok) return { error: `Backend inaccessible : ${result.error}` };
      if (result.data && result.data.success) return result.data.data || result.data;
      return { error: result.data?.error || 'Erreur sync YouTube' };
    }

    // -----------------------------------------------------------------------
    // 24. get_calendar
    // -----------------------------------------------------------------------
    case 'get_calendar': {
      const calendar = loadJSON('calendar') || {};
      const projects = loadJSON('projects') || [];
      const currentWeek = getCurrentWeekNumber();
      const weekProjects = projects.filter(p => p.week === currentWeek);
      return {
        currentWeek,
        calendarData: calendar,
        weekProjects: weekProjects.map(p => ({
          id: p.id,
          title: p.title,
          pillar: p.pillar,
          status: p.status,
          cascade: (p.cascade || []).map(c => ({ label: c.label, platform: c.platform, status: c.status }))
        }))
      };
    }

    // -----------------------------------------------------------------------
    // 25. get_profile
    // -----------------------------------------------------------------------
    case 'get_profile': {
      const profile = loadJSON('profile') || { xp: 0, level: 1, streak: 0, achievements: [], totalQuests: 0 };
      const LEVEL_TITLES = ['Debutant', 'Apprenti', 'Createur', 'Producteur', 'Stratege', 'Expert', 'Maitre', 'Legende'];
      const title = LEVEL_TITLES[Math.min((profile.level || 1) - 1, LEVEL_TITLES.length - 1)];
      return { ...profile, levelTitle: title, xpForNextLevel: (profile.level || 1) * 100 };
    }

    // -----------------------------------------------------------------------
    // 26. add_xp
    // -----------------------------------------------------------------------
    case 'add_xp': {
      if (!args.amount) return { error: 'Le parametre "amount" est requis' };
      const profile = loadJSON('profile') || { xp: 0, level: 1, streak: 0, achievements: [], totalQuests: 0 };
      const oldLevel = profile.level || 1;
      profile.xp = (profile.xp || 0) + args.amount;
      const xpPerLevel = 100;
      while (profile.xp >= (profile.level || 1) * xpPerLevel) {
        profile.xp -= (profile.level || 1) * xpPerLevel;
        profile.level = (profile.level || 1) + 1;
      }
      saveJSON('profile', profile);
      const leveledUp = profile.level > oldLevel;
      return { message: `+${args.amount} XP${args.reason ? ' (' + args.reason + ')' : ''}${leveledUp ? ' — LEVEL UP ! Niveau ' + profile.level : ''}`, profile: { level: profile.level, xp: profile.xp, streak: profile.streak } };
    }

    // -----------------------------------------------------------------------
    // 27. get_settings
    // -----------------------------------------------------------------------
    case 'get_settings': {
      const settings = loadJSON('settings') || {};
      // Mask API keys for security
      const masked = { ...settings };
      if (masked.openrouterApiKey) masked.openrouterApiKey = '***' + masked.openrouterApiKey.slice(-4);
      if (masked.falApiKey) masked.falApiKey = '***' + masked.falApiKey.slice(-4);
      if (masked.youtubeApiKey) masked.youtubeApiKey = '***' + masked.youtubeApiKey.slice(-4);
      if (masked.backendApiKey) masked.backendApiKey = '***' + masked.backendApiKey.slice(-4);
      return masked;
    }

    // -----------------------------------------------------------------------
    // 28. update_settings
    // -----------------------------------------------------------------------
    case 'update_settings': {
      const settings = loadJSON('settings') || {};
      if (args.goals) settings.goals = { ...(settings.goals || {}), ...args.goals };
      if (args.name) settings.name = args.name;
      if (args.openrouterApiKey) settings.openrouterApiKey = args.openrouterApiKey;
      if (args.openrouterDefaultModel) settings.openrouterDefaultModel = args.openrouterDefaultModel;
      if (args.falApiKey) settings.falApiKey = args.falApiKey;
      if (args.youtubeApiKey) settings.youtubeApiKey = args.youtubeApiKey;
      if (args.youtubeChannelId) settings.youtubeChannelId = args.youtubeChannelId;
      saveJSON('settings', settings);
      return { message: 'Parametres mis a jour', settings: { name: settings.name, goals: settings.goals } };
    }

    // -----------------------------------------------------------------------
    // Outil inconnu
    // -----------------------------------------------------------------------
    default:
      return { error: `Outil inconnu : ${toolName}` };
  }
}

// ---------------------------------------------------------------------------
// Transport JSON-RPC 2.0 — Content-Length framing (MCP standard)
// ---------------------------------------------------------------------------

let buffer = '';

function send(msg) {
  const json = JSON.stringify(msg);
  const byteLength = Buffer.byteLength(json, 'utf-8');
  process.stdout.write(`Content-Length: ${byteLength}\r\n\r\n${json}`);
}

function sendResult(id, result) {
  send({
    jsonrpc: '2.0',
    id,
    result
  });
}

function sendError(id, code, message) {
  send({
    jsonrpc: '2.0',
    id,
    error: { code, message }
  });
}

function handleMessage(msg) {
  // --- initialize ---
  if (msg.method === 'initialize') {
    sendResult(msg.id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO
    });
    return;
  }

  // --- notifications/initialized ---
  if (msg.method === 'notifications/initialized') {
    return;
  }

  // --- tools/list ---
  if (msg.method === 'tools/list') {
    sendResult(msg.id, { tools: TOOLS_LIST });
    return;
  }

  // --- tools/call ---
  if (msg.method === 'tools/call') {
    const toolName = msg.params && msg.params.name;
    const toolArgs = (msg.params && msg.params.arguments) || {};

    if (!toolName) {
      sendError(msg.id, -32602, 'Parametre "name" manquant dans tools/call');
      return;
    }

    const toolExists = TOOLS_LIST.some(t => t.name === toolName);
    if (!toolExists) {
      sendResult(msg.id, {
        content: [{
          type: 'text',
          text: JSON.stringify({ error: `Outil inconnu : ${toolName}` }, null, 2)
        }],
        isError: true
      });
      return;
    }

    try {
      const resultOrPromise = executeTool(toolName, toolArgs);

      Promise.resolve(resultOrPromise).then(result => {
        const hasError = result && result.error;
        sendResult(msg.id, {
          content: [{
            type: 'text',
            text: JSON.stringify(result, null, 2)
          }],
          isError: hasError ? true : undefined
        });
      }).catch(err => {
        process.stderr.write(`[tribal-flow-mcp] Erreur async ${toolName} : ${err.message}\n`);
        sendResult(msg.id, {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: err.message }, null, 2)
          }],
          isError: true
        });
      });
    } catch (err) {
      process.stderr.write(`[tribal-flow-mcp] Erreur execution ${toolName} : ${err.message}\n${err.stack}\n`);
      sendResult(msg.id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            error: `Erreur lors de l'execution de ${toolName} : ${err.message}`
          }, null, 2)
        }],
        isError: true
      });
    }
    return;
  }

  // --- Methode inconnue ---
  if (msg.id !== undefined && msg.id !== null) {
    sendError(msg.id, -32601, `Methode inconnue : ${msg.method}`);
  }
}

// ---------------------------------------------------------------------------
// Lecture stdin : Content-Length framing
// ---------------------------------------------------------------------------

process.stdin.setEncoding('utf-8');

process.stdin.on('data', (chunk) => {
  buffer += chunk;

  while (true) {
    const headerEnd = buffer.indexOf('\r\n\r\n');
    if (headerEnd === -1) break;

    const headerSection = buffer.slice(0, headerEnd);
    const match = headerSection.match(/Content-Length:\s*(\d+)/i);
    if (!match) {
      buffer = buffer.slice(headerEnd + 4);
      continue;
    }

    const contentLength = parseInt(match[1], 10);
    const bodyStart = headerEnd + 4;

    if (Buffer.byteLength(buffer.slice(bodyStart), 'utf-8') < contentLength) {
      break;
    }

    const bodyBytes = Buffer.from(buffer.slice(bodyStart), 'utf-8');
    const body = bodyBytes.slice(0, contentLength).toString('utf-8');
    const remainingBytes = bodyBytes.slice(contentLength).toString('utf-8');
    buffer = remainingBytes;

    try {
      const msg = JSON.parse(body);
      handleMessage(msg);
    } catch (err) {
      process.stderr.write(`[tribal-flow-mcp] Erreur parsing JSON : ${err.message}\n`);
    }
  }
});

// ---------------------------------------------------------------------------
// Gestion propre de la fermeture
// ---------------------------------------------------------------------------

process.stdin.on('end', () => {
  process.exit(0);
});

process.on('SIGTERM', () => {
  process.exit(0);
});

process.on('SIGINT', () => {
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  process.stderr.write(`[tribal-flow-mcp] Exception non geree : ${err.message}\n${err.stack}\n`);
});

// Log de demarrage (stderr pour ne pas polluer le protocole MCP sur stdout)
process.stderr.write(`[tribal-flow-mcp] Serveur demarre - ${TOOLS_LIST.length} outils disponibles\n`);
process.stderr.write(`[tribal-flow-mcp] Repertoire de donnees : ${DATA_DIR}\n`);
