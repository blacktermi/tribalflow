/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TRIBAL FLOW MCP — Streamable HTTP Transport
 * ═══════════════════════════════════════════════════════════════════════════════
 * Expose les 28 outils Tribal Flow via MCP JSON-RPC 2.0 over HTTP.
 * Compatible avec Claude.ai, Claude Desktop, et tout client MCP.
 *
 * POST /mcp → Requete MCP (initialize, tools/list, tools/call)
 */

const PROTOCOL_VERSION = '2024-11-05';
const SERVER_INFO = { name: 'tribal-flow-mcp', version: '2.0.0' };

// ---------------------------------------------------------------------------
// Templates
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

const PILLAR_LABELS = { education: 'Education / IA', portfolio: 'Portfolio', preuve: 'Preuve Sociale', offres: 'Offres & Services', mindset: 'Mindset' };
const STATUS_LABELS = { a_faire: 'A faire', en_cours: 'En cours', pret: 'Pret', publie: 'Publie' };
const POTENTIAL_LABELS = { tres_fort: 'Tres fort', fort: 'Fort', moyen: 'Moyen' };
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
// Tool definitions (28 outils)
// ---------------------------------------------------------------------------

const TOOLS_LIST = [
  { name: 'get_projects', description: 'Liste tous les projets video avec statut, progression cascade et checklist.', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'get_project', description: 'Retourne les details complets d\'un projet par ID : cascade (10 contenus), checklist, notes.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'ID du projet' } }, required: ['id'] } },
  { name: 'create_project', description: 'Cree un projet avec cascade automatique (10 contenus : YouTube, Shorts, Carrousel, Facebook, X, Threads, Stories) et checklist de production.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, pillar: { type: 'string', enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset'] }, weekNumber: { type: 'number' }, notes: { type: 'string' } }, required: ['title', 'pillar'] } },
  { name: 'update_project', description: 'Met a jour titre, notes ou pilier d\'un projet.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, notes: { type: 'string' }, pillar: { type: 'string', enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset'] } }, required: ['id'] } },
  { name: 'delete_project', description: 'Supprime un projet.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'update_project_status', description: 'Met a jour le statut d\'un element cascade (0-9).', inputSchema: { type: 'object', properties: { projectId: { type: 'string' }, cascadeIndex: { type: 'number' }, status: { type: 'string', enum: ['a_faire', 'en_cours', 'pret', 'publie'] } }, required: ['projectId', 'cascadeIndex', 'status'] } },
  { name: 'toggle_checklist', description: 'Coche/decoche un item de checklist.', inputSchema: { type: 'object', properties: { projectId: { type: 'string' }, checklistId: { type: 'string' }, done: { type: 'boolean' } }, required: ['projectId', 'checklistId', 'done'] } },
  { name: 'get_ideas', description: 'Liste les idees de contenu. Filtrable par pilier et utilisation.', inputSchema: { type: 'object', properties: { pillar: { type: 'string', enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset'] }, unused_only: { type: 'boolean' } }, required: [] } },
  { name: 'create_idea', description: 'Ajoute une idee a la banque.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, pillar: { type: 'string', enum: ['education', 'portfolio', 'preuve', 'offres', 'mindset'] }, format: { type: 'string' }, potential: { type: 'string', enum: ['tres_fort', 'fort', 'moyen'] }, category: { type: 'string', enum: ['long', 'short'] } }, required: ['title', 'pillar'] } },
  { name: 'delete_idea', description: 'Supprime une idee.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'get_tasks', description: 'Liste les taches kanban. Filtrable par statut et priorite.', inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['a_faire', 'en_cours', 'termine'] }, priority: { type: 'string', enum: ['haute', 'moyenne', 'basse'] } }, required: [] } },
  { name: 'create_task', description: 'Cree une tache kanban.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, status: { type: 'string', enum: ['a_faire', 'en_cours', 'termine'] }, priority: { type: 'string', enum: ['haute', 'moyenne', 'basse'] }, dueDate: { type: 'string' }, projectId: { type: 'string' } }, required: ['title'] } },
  { name: 'update_task', description: 'Met a jour une tache.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, status: { type: 'string', enum: ['a_faire', 'en_cours', 'termine'] }, priority: { type: 'string', enum: ['haute', 'moyenne', 'basse'] }, dueDate: { type: 'string' }, projectId: { type: 'string' } }, required: ['id'] } },
  { name: 'delete_task', description: 'Supprime une tache.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'get_timer_sessions', description: 'Liste les sessions timer/pomodoro.', inputSchema: { type: 'object', properties: { limit: { type: 'number' } }, required: [] } },
  { name: 'create_timer_session', description: 'Enregistre une session timer.', inputSchema: { type: 'object', properties: { duration: { type: 'number', description: 'Duree en secondes' }, taskId: { type: 'string' }, type: { type: 'string', enum: ['focus', 'break'] } }, required: ['duration'] } },
  { name: 'generate_script', description: 'Genere un script video via OpenRouter (5 plateformes).', inputSchema: { type: 'object', properties: { projectId: { type: 'string' }, platform: { type: 'string', enum: ['youtube_long', 'youtube_short', 'tiktok', 'instagram_reel', 'facebook_short'] }, model: { type: 'string' } }, required: ['projectId', 'platform'] } },
  { name: 'generate_thumbnail', description: 'Genere une miniature via Fal.ai.', inputSchema: { type: 'object', properties: { prompt: { type: 'string' }, projectId: { type: 'string' }, model: { type: 'string', enum: ['seedream', 'nano-banana-pro'] }, aspectRatio: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:3', '3:4'] } }, required: ['prompt'] } },
  { name: 'sync_youtube', description: 'Sync stats YouTube pour un projet.', inputSchema: { type: 'object', properties: { projectId: { type: 'string' } }, required: ['projectId'] } },
  { name: 'get_stats', description: 'KPIs : projets, publications, streak, audience, gamification.', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'get_quests', description: 'Quetes quotidiennes avec progression.', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'complete_quest', description: 'Complete une quete et attribue les XP.', inputSchema: { type: 'object', properties: { questId: { type: 'string' } }, required: ['questId'] } },
  { name: 'get_calendar', description: 'Calendrier de la semaine avec projets planifies.', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'get_profile', description: 'Profil : XP, niveau, streak, achievements.', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'add_xp', description: 'Ajoute des XP avec level-up automatique.', inputSchema: { type: 'object', properties: { amount: { type: 'number' }, reason: { type: 'string' } }, required: ['amount'] } },
  { name: 'search_content', description: 'Recherche projets et idees par mot-cle.', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
  { name: 'get_settings', description: 'Parametres (objectifs KPI, cles API masquees).', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'update_settings', description: 'Met a jour les parametres.', inputSchema: { type: 'object', properties: { goals: { type: 'object' }, name: { type: 'string' }, openrouterApiKey: { type: 'string' }, falApiKey: { type: 'string' }, youtubeApiKey: { type: 'string' }, youtubeChannelId: { type: 'string' } }, required: [] } }
];

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

module.exports = function (dataService, broadcast) {
  const router = require('express').Router();

  // Helpers
  function generateId() { return 'tf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9); }
  function getCurrentWeekNumber() { const d = new Date(); const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7)); const ys = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1)); return Math.ceil(((utc - ys) / 86400000 + 1) / 7); }
  function getTodayISO() { return new Date().toISOString().slice(0, 10); }

  function calculateProgress(project) {
    const ct = project.cascade ? project.cascade.length : 10;
    const cd = project.cascade ? project.cascade.filter(c => c.status === 'publie').length : 0;
    const cht = project.checklist ? project.checklist.length : 0;
    const chd = project.checklist ? project.checklist.filter(c => c.done).length : 0;
    return { cascadeDone: cd, cascadeTotal: ct, cascadePercent: ct > 0 ? Math.round((cd / ct) * 100) : 0, checklistDone: chd, checklistTotal: cht, checklistPercent: cht > 0 ? Math.round((chd / cht) * 100) : 0 };
  }

  // Internal backend HTTP call for AI routes
  function internalHttp(method, path, body) {
    const http = require('http');
    return new Promise((resolve) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({ hostname: 'localhost', port: process.env.PORT || 3847, path, method, headers: { 'Content-Type': 'application/json', 'X-API-Key': process.env.API_KEY || 'tribal-flow-dev-key-2026', ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}) } }, (res) => {
        let data = ''; res.on('data', c => data += c); res.on('end', () => { try { resolve({ ok: true, data: JSON.parse(data) }); } catch { resolve({ ok: true, data: null }); } });
      });
      req.on('error', e => resolve({ ok: false, error: e.message }));
      req.setTimeout(120000, () => { req.destroy(); resolve({ ok: false, error: 'Timeout' }); });
      if (payload) req.write(payload);
      req.end();
    });
  }

  async function ensureDailyQuests() {
    const today = getTodayISO();
    let q = await dataService.load('quests');
    if (q && q.date === today) return q;
    const shuffled = [...QUEST_TEMPLATES].sort(() => Math.random() - 0.5);
    q = { date: today, items: shuffled.slice(0, 4).map((t, i) => ({ id: 'quest-' + i, title: t.title, type: t.type, target: t.target, xp: t.xp, progress: 0, done: false })), bonusCompleted: false };
    await dataService.save('quests', q);
    return q;
  }

  // -----------------------------------------------------------------------
  // Tool execution
  // -----------------------------------------------------------------------

  async function executeTool(name, args) {
    switch (name) {

      case 'get_projects': {
        const projects = await dataService.load('projects') || [];
        return projects.map(p => ({ id: p.id, title: p.title, pillar: p.pillar, pillarLabel: PILLAR_LABELS[p.pillar], week: p.week, status: p.status, statusLabel: STATUS_LABELS[p.status], progress: calculateProgress(p), createdAt: p.createdAt }));
      }

      case 'get_project': {
        if (!args.id) return { error: '"id" requis' };
        const p = (await dataService.load('projects') || []).find(x => x.id === args.id);
        if (!p) return { error: `Projet introuvable : ${args.id}` };
        return { ...p, pillarLabel: PILLAR_LABELS[p.pillar], statusLabel: STATUS_LABELS[p.status], progress: calculateProgress(p), cascade: (p.cascade || []).map((c, i) => ({ ...c, index: i, statusLabel: STATUS_LABELS[c.status] })) };
      }

      case 'create_project': {
        if (!args.title || !args.pillar) return { error: '"title" et "pillar" requis' };
        const cascade = CASCADE_TEMPLATE.map((t, i) => ({ id: generateId(), type: t.type, label: t.label, platform: t.platform, status: 'a_faire', order: i }));
        const checklist = CHECKLIST_TEMPLATE.map(t => ({ id: t.id + '-' + generateId(), label: t.label, done: false }));
        const project = { id: generateId(), title: args.title, pillar: args.pillar, week: parseInt(args.weekNumber) || getCurrentWeekNumber(), notes: args.notes || '', status: 'a_faire', cascade, checklist, ideaId: null, createdAt: new Date().toISOString(), publishedAt: null };
        const projects = await dataService.load('projects') || [];
        projects.push(project);
        await dataService.save('projects', projects);
        broadcast('projects', projects);
        return { message: `Projet "${project.title}" cree`, project: { id: project.id, title: project.title, pillar: project.pillar, week: project.week, cascadeItems: cascade.length, checklistItems: checklist.length } };
      }

      case 'update_project': {
        if (!args.id) return { error: '"id" requis' };
        const projects = await dataService.load('projects') || [];
        const p = projects.find(x => x.id === args.id);
        if (!p) return { error: `Projet introuvable : ${args.id}` };
        if (args.title) p.title = args.title;
        if (args.notes !== undefined) p.notes = args.notes;
        if (args.pillar) p.pillar = args.pillar;
        await dataService.save('projects', projects);
        broadcast('projects', projects);
        return { message: `Projet "${p.title}" mis a jour` };
      }

      case 'delete_project': {
        if (!args.id) return { error: '"id" requis' };
        let projects = await dataService.load('projects') || [];
        const idx = projects.findIndex(x => x.id === args.id);
        if (idx === -1) return { error: `Projet introuvable` };
        const removed = projects.splice(idx, 1)[0];
        await dataService.save('projects', projects);
        broadcast('projects', projects);
        return { message: `Projet "${removed.title}" supprime` };
      }

      case 'update_project_status': {
        if (!args.projectId || args.cascadeIndex === undefined || !args.status) return { error: '"projectId", "cascadeIndex" et "status" requis' };
        const projects = await dataService.load('projects') || [];
        const p = projects.find(x => x.id === args.projectId);
        if (!p) return { error: `Projet introuvable` };
        const i = parseInt(args.cascadeIndex);
        if (isNaN(i) || i < 0 || !p.cascade || i >= p.cascade.length) return { error: `Index invalide (0-${(p.cascade || []).length - 1})` };
        const prev = p.cascade[i].status;
        p.cascade[i].status = args.status;
        const all = p.cascade.every(c => c.status === 'publie');
        if (all) { p.status = 'publie'; if (!p.publishedAt) p.publishedAt = new Date().toISOString(); }
        else if (p.cascade.some(c => c.status === 'publie' || c.status === 'pret')) p.status = 'pret';
        else if (p.cascade.some(c => c.status === 'en_cours')) p.status = 'en_cours';
        else p.status = 'a_faire';
        await dataService.save('projects', projects);
        broadcast('projects', projects);
        return { message: `${p.cascade[i].label} : ${STATUS_LABELS[prev]} → ${STATUS_LABELS[args.status]}`, progress: calculateProgress(p) };
      }

      case 'toggle_checklist': {
        if (!args.projectId || !args.checklistId || args.done === undefined) return { error: 'Params requis' };
        const projects = await dataService.load('projects') || [];
        const p = projects.find(x => x.id === args.projectId);
        if (!p) return { error: 'Projet introuvable' };
        const item = (p.checklist || []).find(c => c.id === args.checklistId);
        if (!item) return { error: 'Item introuvable' };
        item.done = !!args.done;
        await dataService.save('projects', projects);
        broadcast('projects', projects);
        return { message: `"${item.label}" ${item.done ? 'coche' : 'decoche'}`, progress: calculateProgress(p) };
      }

      case 'get_ideas': {
        let ideas = await dataService.load('ideas') || [];
        if (args.pillar) ideas = ideas.filter(i => i.pillar === args.pillar);
        if (args.unused_only) ideas = ideas.filter(i => !i.used);
        return ideas.map(i => ({ id: i.id, title: i.title, pillar: i.pillar, pillarLabel: PILLAR_LABELS[i.pillar], format: i.format || '', potential: i.potential || 'moyen', used: !!i.used, category: i.category || 'long' }));
      }

      case 'create_idea': {
        if (!args.title || !args.pillar) return { error: '"title" et "pillar" requis' };
        const idea = { id: generateId(), title: args.title, pillar: args.pillar, format: args.format || '', potential: args.potential || 'moyen', used: false, category: args.category || 'long' };
        const ideas = await dataService.load('ideas') || [];
        ideas.push(idea);
        await dataService.save('ideas', ideas);
        broadcast('ideas', ideas);
        return { message: `Idee "${idea.title}" ajoutee`, idea };
      }

      case 'delete_idea': {
        if (!args.id) return { error: '"id" requis' };
        let ideas = await dataService.load('ideas') || [];
        const idx = ideas.findIndex(i => i.id === args.id);
        if (idx === -1) return { error: 'Idee introuvable' };
        const removed = ideas.splice(idx, 1)[0];
        await dataService.save('ideas', ideas);
        broadcast('ideas', ideas);
        return { message: `Idee "${removed.title}" supprimee` };
      }

      case 'get_tasks': {
        let tasks = await dataService.load('tasks') || [];
        if (args.status) tasks = tasks.filter(t => t.status === args.status);
        if (args.priority) tasks = tasks.filter(t => t.priority === args.priority);
        return { total: tasks.length, tasks: tasks.map(t => ({ id: t.id, title: t.title, description: t.description || '', status: t.status, priority: t.priority, dueDate: t.dueDate, projectId: t.projectId, totalFocusTime: t.totalFocusTime || 0, createdAt: t.createdAt })) };
      }

      case 'create_task': {
        if (!args.title) return { error: '"title" requis' };
        const task = { id: generateId(), title: args.title, description: args.description || '', status: args.status || 'a_faire', priority: args.priority || 'moyenne', dueDate: args.dueDate ? new Date(args.dueDate).toISOString() : null, projectId: args.projectId || null, totalFocusTime: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), completedAt: null };
        const tasks = await dataService.load('tasks') || [];
        tasks.push(task);
        await dataService.save('tasks', tasks);
        broadcast('tasks', tasks);
        return { message: `Tache "${task.title}" creee`, task };
      }

      case 'update_task': {
        if (!args.id) return { error: '"id" requis' };
        const tasks = await dataService.load('tasks') || [];
        const t = tasks.find(x => x.id === args.id);
        if (!t) return { error: 'Tache introuvable' };
        if (args.title) t.title = args.title;
        if (args.description !== undefined) t.description = args.description;
        if (args.status) { t.status = args.status; if (args.status === 'termine' && !t.completedAt) t.completedAt = new Date().toISOString(); }
        if (args.priority) t.priority = args.priority;
        if (args.dueDate !== undefined) t.dueDate = args.dueDate ? new Date(args.dueDate).toISOString() : null;
        if (args.projectId !== undefined) t.projectId = args.projectId || null;
        t.updatedAt = new Date().toISOString();
        await dataService.save('tasks', tasks);
        broadcast('tasks', tasks);
        return { message: `Tache "${t.title}" mise a jour`, task: t };
      }

      case 'delete_task': {
        if (!args.id) return { error: '"id" requis' };
        let tasks = await dataService.load('tasks') || [];
        const idx = tasks.findIndex(t => t.id === args.id);
        if (idx === -1) return { error: 'Tache introuvable' };
        const removed = tasks.splice(idx, 1)[0];
        await dataService.save('tasks', tasks);
        broadcast('tasks', tasks);
        return { message: `Tache "${removed.title}" supprimee` };
      }

      case 'get_timer_sessions': {
        let sessions = await dataService.load('timerSessions') || [];
        return { total: sessions.length, sessions: sessions.slice(-(args.limit || 50)).reverse() };
      }

      case 'create_timer_session': {
        if (!args.duration) return { error: '"duration" requis (secondes)' };
        const session = { id: generateId(), taskId: args.taskId || null, duration: args.duration, type: args.type || 'focus', startedAt: new Date(Date.now() - args.duration * 1000).toISOString(), completedAt: new Date().toISOString() };
        const sessions = await dataService.load('timerSessions') || [];
        sessions.push(session);
        await dataService.save('timerSessions', sessions);
        if (args.taskId && args.type !== 'break') {
          const tasks = await dataService.load('tasks') || [];
          const t = tasks.find(x => x.id === args.taskId);
          if (t) { t.totalFocusTime = (t.totalFocusTime || 0) + args.duration; await dataService.save('tasks', tasks); }
        }
        return { message: `Session de ${Math.round(args.duration / 60)} min enregistree`, session };
      }

      case 'generate_script': {
        if (!args.projectId || !args.platform) return { error: '"projectId" et "platform" requis' };
        const r = await internalHttp('POST', '/api/v1/scripts/generate', { projectId: args.projectId, platform: args.platform, model: args.model });
        if (!r.ok) return { error: `Backend : ${r.error}` };
        if (r.data?.success) { const s = r.data.data; return { message: `Script genere pour ${s.platformLabel}`, scriptId: s.id, model: s.model, preview: s.content.substring(0, 500) }; }
        return { error: r.data?.error || 'Erreur generation' };
      }

      case 'generate_thumbnail': {
        if (!args.prompt) return { error: '"prompt" requis' };
        const r = await internalHttp('POST', '/api/v1/thumbnails/generate', { prompt: args.prompt, projectId: args.projectId, model: args.model || 'seedream', aspectRatio: args.aspectRatio || '16:9' });
        if (!r.ok) return { error: `Backend : ${r.error}` };
        if (r.data?.success) { const t = r.data.data; return { message: 'Miniature generee', imageUrl: t.url, model: t.model }; }
        return { error: r.data?.error || 'Erreur generation' };
      }

      case 'sync_youtube': {
        if (!args.projectId) return { error: '"projectId" requis' };
        const r = await internalHttp('POST', '/api/v1/youtube/sync-project', { projectId: args.projectId });
        if (!r.ok) return { error: `Backend : ${r.error}` };
        return r.data?.success ? (r.data.data || r.data) : { error: r.data?.error || 'Erreur sync' };
      }

      case 'get_stats': {
        const stats = await dataService.load('stats') || {};
        const projects = await dataService.load('projects') || [];
        const ideas = await dataService.load('ideas') || [];
        const profile = await dataService.load('profile') || {};
        const settings = await dataService.load('settings') || {};
        let totalCascade = 0;
        projects.forEach(p => { if (p.cascade) totalCascade += p.cascade.filter(c => c.status === 'publie').length; });
        const pillarDist = {};
        Object.keys(PILLAR_LABELS).forEach(k => { const c = projects.filter(p => p.pillar === k).length; pillarDist[k] = { label: PILLAR_LABELS[k], count: c }; });
        return { audience: stats, goals: settings.goals || {}, productivity: { totalProjects: projects.length, published: projects.filter(p => p.status === 'publie').length, inProgress: projects.filter(p => p.status === 'en_cours').length, totalCascadePublished: totalCascade, totalIdeas: ideas.length, unusedIdeas: ideas.filter(i => !i.used).length }, pillarDistribution: pillarDist, gamification: { level: profile.level || 1, xp: profile.xp || 0, streak: profile.streak || 0 } };
      }

      case 'get_quests': {
        const q = ensureDailyQuests();
        const profile = await dataService.load('profile') || {};
        return { date: q.date, quests: (q.items || []).map(x => ({ id: x.id, title: x.title, xp: x.xp, done: !!x.done })), profile: { level: profile.level || 1, xp: profile.xp || 0, streak: profile.streak || 0 } };
      }

      case 'complete_quest': {
        if (!args.questId) return { error: '"questId" requis' };
        const q = ensureDailyQuests();
        const quest = (q.items || []).find(x => x.id === args.questId);
        if (!quest) return { error: 'Quete introuvable' };
        if (quest.done) return { error: 'Deja completee' };
        quest.done = true; quest.progress = quest.target;
        const profile = await dataService.load('profile') || { xp: 0, level: 1, streak: 0, totalQuests: 0 };
        profile.xp = (profile.xp || 0) + quest.xp;
        profile.totalQuests = (profile.totalQuests || 0) + 1;
        while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; }
        let bonus = 0;
        if ((q.items || []).every(x => x.done) && !q.bonusCompleted) { q.bonusCompleted = true; bonus = 200; profile.xp += bonus; profile.streak = (profile.streak || 0) + 1; while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; } }
        await dataService.save('quests', q);
        await dataService.save('profile', profile);
        return { message: `+${quest.xp} XP${bonus ? ` + ${bonus} XP bonus` : ''}`, profile: { level: profile.level, xp: profile.xp, streak: profile.streak } };
      }

      case 'get_calendar': {
        const calendar = await dataService.load('calendar') || {};
        const projects = await dataService.load('projects') || [];
        const week = getCurrentWeekNumber();
        return { currentWeek: week, calendarData: calendar, weekProjects: projects.filter(p => p.week === week).map(p => ({ id: p.id, title: p.title, pillar: p.pillar, status: p.status, cascade: (p.cascade || []).map(c => ({ label: c.label, platform: c.platform, status: c.status })) })) };
      }

      case 'get_profile': {
        const profile = await dataService.load('profile') || { xp: 0, level: 1, streak: 0, achievements: [] };
        const titles = ['Debutant', 'Apprenti', 'Createur', 'Producteur', 'Stratege', 'Expert', 'Maitre', 'Legende'];
        return { ...profile, levelTitle: titles[Math.min((profile.level || 1) - 1, titles.length - 1)], xpForNextLevel: (profile.level || 1) * 100 };
      }

      case 'add_xp': {
        if (!args.amount) return { error: '"amount" requis' };
        const profile = await dataService.load('profile') || { xp: 0, level: 1, streak: 0 };
        const oldLvl = profile.level || 1;
        profile.xp = (profile.xp || 0) + args.amount;
        while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; }
        await dataService.save('profile', profile);
        return { message: `+${args.amount} XP${profile.level > oldLvl ? ' — LEVEL UP ! Niveau ' + profile.level : ''}`, profile };
      }

      case 'search_content': {
        if (!args.query) return { error: '"query" requis' };
        const q = args.query.toLowerCase();
        const projects = (await dataService.load('projects') || []).filter(p => [p.title, p.pillar, p.notes, p.status].filter(Boolean).join(' ').toLowerCase().includes(q));
        const ideas = (await dataService.load('ideas') || []).filter(i => [i.title, i.pillar, i.format].filter(Boolean).join(' ').toLowerCase().includes(q));
        return { query: args.query, totalResults: projects.length + ideas.length, projects: projects.map(p => ({ type: 'project', id: p.id, title: p.title, pillar: p.pillar, status: p.status })), ideas: ideas.map(i => ({ type: 'idea', id: i.id, title: i.title, pillar: i.pillar, format: i.format })) };
      }

      case 'get_settings': {
        const s = await dataService.load('settings') || {};
        const masked = { ...s };
        ['openrouterApiKey', 'falApiKey', 'youtubeApiKey', 'backendApiKey'].forEach(k => { if (masked[k]) masked[k] = '***' + masked[k].slice(-4); });
        return masked;
      }

      case 'update_settings': {
        const s = await dataService.load('settings') || {};
        if (args.goals) s.goals = { ...(s.goals || {}), ...args.goals };
        if (args.name) s.name = args.name;
        ['openrouterApiKey', 'openrouterDefaultModel', 'falApiKey', 'youtubeApiKey', 'youtubeChannelId'].forEach(k => { if (args[k]) s[k] = args[k]; });
        await dataService.save('settings', s);
        return { message: 'Parametres mis a jour' };
      }

      default:
        return { error: `Outil inconnu : ${name}` };
    }
  }

  // -----------------------------------------------------------------------
  // MCP JSON-RPC 2.0 HTTP Handler
  // -----------------------------------------------------------------------

  router.post('/', async (req, res) => {
    const msg = req.body;

    if (!msg || !msg.jsonrpc) {
      return res.status(400).json({ jsonrpc: '2.0', error: { code: -32600, message: 'Invalid JSON-RPC request' }, id: null });
    }

    // initialize
    if (msg.method === 'initialize') {
      return res.json({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: SERVER_INFO } });
    }

    // notifications/initialized
    if (msg.method === 'notifications/initialized') {
      return res.json({ jsonrpc: '2.0', id: msg.id, result: {} });
    }

    // tools/list
    if (msg.method === 'tools/list') {
      return res.json({ jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS_LIST } });
    }

    // tools/call
    if (msg.method === 'tools/call') {
      const toolName = msg.params?.name;
      const toolArgs = msg.params?.arguments || {};

      if (!toolName) {
        return res.json({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: JSON.stringify({ error: 'Parametre "name" manquant' }) }], isError: true } });
      }

      try {
        const result = await executeTool(toolName, toolArgs);
        const hasError = result && result.error;
        return res.json({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], isError: hasError ? true : undefined } });
      } catch (err) {
        return res.json({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }], isError: true } });
      }
    }

    // Unknown method
    return res.status(400).json({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Methode inconnue : ${msg.method}` } });
  });

  // GET /mcp - info
  router.get('/', (req, res) => {
    res.json({ name: SERVER_INFO.name, version: SERVER_INFO.version, protocol: PROTOCOL_VERSION, tools: TOOLS_LIST.length, description: 'Tribal Flow MCP Server — POST JSON-RPC 2.0 pour interagir.' });
  });

  return router;
};
