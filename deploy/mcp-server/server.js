/**
 * ═══════════════════════════════════════════════════════════════
 * TRIBAL FLOW MCP — Remote Server (SDK-based, stateless)
 * ═══════════════════════════════════════════════════════════════
 * Serveur MCP standalone pour Claude.ai / clients MCP distants.
 * Utilise @modelcontextprotocol/sdk (meme pattern que Tribal Ops).
 *
 * Port : 3848 (proxy par Nginx → https://tribalprint.ci/flow-mcp/)
 */

import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3848;
const DATA_DIR = path.join(__dirname, 'data');

// ═════════════════════════════════════════════════════════════
// DataService (fichiers JSON)
// ═════════════════════════════════════════════════════════════

class DataService {
  constructor(dir) { this.dir = dir; this._init(); }

  async _init() {
    try { await fs.mkdir(this.dir, { recursive: true }); } catch {}
  }

  async load(collection) {
    try {
      const raw = await fs.readFile(path.join(this.dir, `${collection}.json`), 'utf-8');
      return JSON.parse(raw);
    } catch (e) {
      if (e.code === 'ENOENT') return this._defaults(collection);
      throw e;
    }
  }

  async save(collection, data) {
    await fs.writeFile(path.join(this.dir, `${collection}.json`), JSON.stringify(data, null, 2), 'utf-8');
  }

  _defaults(c) {
    const d = {
      projects: [], ideas: [], tasks: [], timerSessions: [],
      calendar: { events: [], weeks: {} },
      stats: { totalProjects: 0, completedProjects: 0, totalIdeas: 0, weeklyOutput: 0, pillars: {} },
      profile: { name: 'Joseph Kakou', level: 1, xp: 0, xpToNextLevel: 100, title: 'Recrue Creative', streak: 0, badges: [], history: [] },
      quests: { daily: [], lastGenerated: null },
      settings: { theme: 'dark', language: 'fr', notifications: true, autoSave: true }
    };
    return d[c] || {};
  }
}

const ds = new DataService(DATA_DIR);

// ═════════════════════════════════════════════════════════════
// Constants & Templates
// ═════════════════════════════════════════════════════════════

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

// ═════════════════════════════════════════════════════════════
// Helpers
// ═════════════════════════════════════════════════════════════

function gid() { return 'tf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9); }
function weekNum() { const d = new Date(); const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); u.setUTCDate(u.getUTCDate() + 4 - (u.getUTCDay() || 7)); const y = new Date(Date.UTC(u.getUTCFullYear(), 0, 1)); return Math.ceil(((u - y) / 86400000 + 1) / 7); }
function today() { return new Date().toISOString().slice(0, 10); }

function calcProgress(p) {
  const ct = p.cascade ? p.cascade.length : 10;
  const cd = p.cascade ? p.cascade.filter(c => c.status === 'publie').length : 0;
  const cht = p.checklist ? p.checklist.length : 0;
  const chd = p.checklist ? p.checklist.filter(c => c.done).length : 0;
  return { cascadeDone: cd, cascadeTotal: ct, cascadePercent: ct > 0 ? Math.round((cd / ct) * 100) : 0, checklistDone: chd, checklistTotal: cht, checklistPercent: cht > 0 ? Math.round((chd / cht) * 100) : 0 };
}

async function ensureQuests() {
  const t = today();
  let q = await ds.load('quests');
  if (q && q.date === t) return q;
  const sh = [...QUEST_TEMPLATES].sort(() => Math.random() - 0.5);
  q = { date: t, items: sh.slice(0, 4).map((x, i) => ({ id: 'quest-' + i, title: x.title, type: x.type, target: x.target, xp: x.xp, progress: 0, done: false })), bonusCompleted: false };
  await ds.save('quests', q);
  return q;
}

function text(t) { return { content: [{ type: 'text', text: typeof t === 'string' ? t : JSON.stringify(t, null, 2) }] }; }

// ═════════════════════════════════════════════════════════════
// MCP Server Factory (stateless — fresh per request)
// ═════════════════════════════════════════════════════════════

function createMcpServer() {
  const server = new McpServer({
    name: 'tribal-flow-mcp',
    version: '2.0.0',
    description: 'Tribal Flow — Content Command Center pour creer, planifier et publier du contenu video multi-plateformes.'
  });

  // ─── PROJETS ───────────────────────────────────────────────

  server.tool(
    'get_projects',
    'Liste tous les projets video avec statut, progression cascade et checklist.',
    {},
    async () => {
      const projects = await ds.load('projects');
      return text(projects.map(p => ({ id: p.id, title: p.title, pillar: p.pillar, pillarLabel: PILLAR_LABELS[p.pillar], week: p.week || p.weekNumber, status: p.status, statusLabel: STATUS_LABELS[p.status], progress: calcProgress(p), createdAt: p.createdAt })));
    }
  );

  server.tool(
    'get_project',
    'Retourne les details complets d\'un projet par ID : cascade (10 contenus), checklist, notes.',
    { id: z.string().describe('ID du projet') },
    async ({ id }) => {
      const ps = await ds.load('projects');
      const p = ps.find(x => x.id === id);
      if (!p) return text({ error: `Projet introuvable : ${id}` });
      return text({ ...p, pillarLabel: PILLAR_LABELS[p.pillar], statusLabel: STATUS_LABELS[p.status], progress: calcProgress(p), cascade: (p.cascade || []).map((c, i) => ({ ...c, index: i, statusLabel: STATUS_LABELS[c.status] })) });
    }
  );

  server.tool(
    'create_project',
    'Cree un projet avec cascade automatique (10 contenus : YouTube, Shorts, Carrousel, Facebook, X, Threads, Stories) et checklist de production.',
    {
      title: z.string().describe('Titre du projet'),
      pillar: z.enum(['education', 'portfolio', 'preuve', 'offres', 'mindset']).describe('Pilier de contenu'),
      weekNumber: z.number().optional().describe('Numero de semaine'),
      notes: z.string().optional().describe('Notes')
    },
    async ({ title, pillar, weekNumber, notes }) => {
      const cascade = CASCADE_TEMPLATE.map((t, i) => ({ id: gid(), type: t.type, label: t.label, platform: t.platform, status: 'a_faire', order: i }));
      const checklist = CHECKLIST_TEMPLATE.map(t => ({ id: t.id + '-' + gid(), label: t.label, done: false }));
      const project = { id: gid(), title, pillar, week: weekNumber || weekNum(), notes: notes || '', status: 'a_faire', cascade, checklist, createdAt: new Date().toISOString(), publishedAt: null };
      const ps = await ds.load('projects');
      ps.push(project);
      await ds.save('projects', ps);
      return text({ message: `Projet "${project.title}" cree`, project: { id: project.id, title: project.title, pillar: project.pillar, week: project.week, cascadeItems: cascade.length, checklistItems: checklist.length } });
    }
  );

  server.tool(
    'update_project',
    'Met a jour titre, notes ou pilier d\'un projet.',
    {
      id: z.string().describe('ID du projet'),
      title: z.string().optional().describe('Nouveau titre'),
      notes: z.string().optional().describe('Nouvelles notes'),
      pillar: z.enum(['education', 'portfolio', 'preuve', 'offres', 'mindset']).optional().describe('Nouveau pilier')
    },
    async ({ id, title, notes, pillar }) => {
      const ps = await ds.load('projects');
      const p = ps.find(x => x.id === id);
      if (!p) return text({ error: `Projet introuvable : ${id}` });
      if (title) p.title = title;
      if (notes !== undefined) p.notes = notes;
      if (pillar) p.pillar = pillar;
      await ds.save('projects', ps);
      return text({ message: `Projet "${p.title}" mis a jour` });
    }
  );

  server.tool(
    'delete_project',
    'Supprime un projet.',
    { id: z.string().describe('ID du projet') },
    async ({ id }) => {
      const ps = await ds.load('projects');
      const idx = ps.findIndex(x => x.id === id);
      if (idx === -1) return text({ error: 'Projet introuvable' });
      const removed = ps.splice(idx, 1)[0];
      await ds.save('projects', ps);
      return text({ message: `Projet "${removed.title}" supprime` });
    }
  );

  server.tool(
    'update_project_status',
    'Met a jour le statut d\'un element cascade (0-9).',
    {
      projectId: z.string().describe('ID du projet'),
      cascadeIndex: z.number().describe('Index cascade (0-9)'),
      status: z.enum(['a_faire', 'en_cours', 'pret', 'publie']).describe('Nouveau statut')
    },
    async ({ projectId, cascadeIndex, status }) => {
      const ps = await ds.load('projects');
      const p = ps.find(x => x.id === projectId);
      if (!p) return text({ error: 'Projet introuvable' });
      const i = cascadeIndex;
      if (i < 0 || !p.cascade || i >= p.cascade.length) return text({ error: `Index invalide (0-${(p.cascade || []).length - 1})` });
      const prev = p.cascade[i].status;
      p.cascade[i].status = status;
      if (p.cascade.every(c => c.status === 'publie')) { p.status = 'publie'; if (!p.publishedAt) p.publishedAt = new Date().toISOString(); }
      else if (p.cascade.some(c => c.status === 'publie' || c.status === 'pret')) p.status = 'pret';
      else if (p.cascade.some(c => c.status === 'en_cours')) p.status = 'en_cours';
      else p.status = 'a_faire';
      await ds.save('projects', ps);
      return text({ message: `${p.cascade[i].label} : ${STATUS_LABELS[prev]} → ${STATUS_LABELS[status]}`, progress: calcProgress(p) });
    }
  );

  server.tool(
    'toggle_checklist',
    'Coche/decoche un item de checklist.',
    {
      projectId: z.string().describe('ID du projet'),
      checklistId: z.string().describe('ID item checklist'),
      done: z.boolean().describe('Cocher (true) ou decocher (false)')
    },
    async ({ projectId, checklistId, done }) => {
      const ps = await ds.load('projects');
      const p = ps.find(x => x.id === projectId);
      if (!p) return text({ error: 'Projet introuvable' });
      const item = (p.checklist || []).find(c => c.id === checklistId);
      if (!item) return text({ error: 'Item introuvable' });
      item.done = !!done;
      await ds.save('projects', ps);
      return text({ message: `"${item.label}" ${item.done ? 'coche' : 'decoche'}`, progress: calcProgress(p) });
    }
  );

  // ─── IDEES ─────────────────────────────────────────────────

  server.tool(
    'get_ideas',
    'Liste les idees de contenu. Filtrable par pilier et utilisation.',
    {
      pillar: z.enum(['education', 'portfolio', 'preuve', 'offres', 'mindset']).optional().describe('Filtrer par pilier'),
      unused_only: z.boolean().optional().describe('Uniquement les non-utilisees')
    },
    async ({ pillar, unused_only }) => {
      let ideas = await ds.load('ideas');
      if (pillar) ideas = ideas.filter(i => i.pillar === pillar);
      if (unused_only) ideas = ideas.filter(i => !i.used && !i.usedInProject);
      return text(ideas.map(i => ({ id: i.id, title: i.title, pillar: i.pillar, pillarLabel: PILLAR_LABELS[i.pillar], format: i.format || '', potential: i.potential || 'moyen', used: !!(i.used || i.usedInProject), category: i.category || 'long' })));
    }
  );

  server.tool(
    'create_idea',
    'Ajoute une idee a la banque.',
    {
      title: z.string().describe('Titre de l\'idee'),
      pillar: z.enum(['education', 'portfolio', 'preuve', 'offres', 'mindset']).describe('Pilier'),
      format: z.string().optional().describe('Format'),
      potential: z.enum(['tres_fort', 'fort', 'moyen']).optional().describe('Potentiel'),
      category: z.enum(['long', 'short']).optional().describe('Categorie')
    },
    async ({ title, pillar, format, potential, category }) => {
      const idea = { id: gid(), title, pillar, format: format || '', potential: potential || 'moyen', used: false, category: category || 'long', createdAt: new Date().toISOString() };
      const ideas = await ds.load('ideas');
      ideas.push(idea);
      await ds.save('ideas', ideas);
      return text({ message: `Idee "${idea.title}" ajoutee`, idea });
    }
  );

  server.tool(
    'delete_idea',
    'Supprime une idee.',
    { id: z.string().describe('ID de l\'idee') },
    async ({ id }) => {
      const ideas = await ds.load('ideas');
      const idx = ideas.findIndex(i => i.id === id);
      if (idx === -1) return text({ error: 'Idee introuvable' });
      const removed = ideas.splice(idx, 1)[0];
      await ds.save('ideas', ideas);
      return text({ message: `Idee "${removed.title}" supprimee` });
    }
  );

  // ─── TACHES ────────────────────────────────────────────────

  server.tool(
    'get_tasks',
    'Liste les taches kanban. Filtrable par statut et priorite.',
    {
      status: z.enum(['a_faire', 'en_cours', 'termine']).optional().describe('Filtrer par statut'),
      priority: z.enum(['haute', 'moyenne', 'basse']).optional().describe('Filtrer par priorite')
    },
    async ({ status, priority }) => {
      let tasks = await ds.load('tasks');
      if (status) tasks = tasks.filter(t => t.status === status);
      if (priority) tasks = tasks.filter(t => t.priority === priority);
      return text({ total: tasks.length, tasks: tasks.map(t => ({ id: t.id, title: t.title, description: t.description || '', status: t.status, priority: t.priority, dueDate: t.dueDate, projectId: t.projectId, totalFocusTime: t.totalFocusTime || 0, createdAt: t.createdAt })) });
    }
  );

  server.tool(
    'create_task',
    'Cree une tache kanban.',
    {
      title: z.string().describe('Titre de la tache'),
      description: z.string().optional().describe('Description'),
      status: z.enum(['a_faire', 'en_cours', 'termine']).optional().describe('Statut'),
      priority: z.enum(['haute', 'moyenne', 'basse']).optional().describe('Priorite'),
      dueDate: z.string().optional().describe('Date limite'),
      projectId: z.string().optional().describe('ID projet lie')
    },
    async ({ title, description, status, priority, dueDate, projectId }) => {
      const task = { id: gid(), title, description: description || '', status: status || 'a_faire', priority: priority || 'moyenne', dueDate: dueDate ? new Date(dueDate).toISOString() : null, projectId: projectId || null, totalFocusTime: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), completedAt: null };
      const tasks = await ds.load('tasks');
      tasks.push(task);
      await ds.save('tasks', tasks);
      return text({ message: `Tache "${task.title}" creee`, task });
    }
  );

  server.tool(
    'update_task',
    'Met a jour une tache.',
    {
      id: z.string().describe('ID de la tache'),
      title: z.string().optional().describe('Nouveau titre'),
      description: z.string().optional().describe('Description'),
      status: z.enum(['a_faire', 'en_cours', 'termine']).optional().describe('Statut'),
      priority: z.enum(['haute', 'moyenne', 'basse']).optional().describe('Priorite'),
      dueDate: z.string().optional().describe('Date limite'),
      projectId: z.string().optional().describe('ID projet lie')
    },
    async ({ id, title, description, status, priority, dueDate, projectId }) => {
      const tasks = await ds.load('tasks');
      const t = tasks.find(x => x.id === id);
      if (!t) return text({ error: 'Tache introuvable' });
      if (title) t.title = title;
      if (description !== undefined) t.description = description;
      if (status) { t.status = status; if (status === 'termine' && !t.completedAt) t.completedAt = new Date().toISOString(); }
      if (priority) t.priority = priority;
      if (dueDate !== undefined) t.dueDate = dueDate ? new Date(dueDate).toISOString() : null;
      if (projectId !== undefined) t.projectId = projectId || null;
      t.updatedAt = new Date().toISOString();
      await ds.save('tasks', tasks);
      return text({ message: `Tache "${t.title}" mise a jour`, task: t });
    }
  );

  server.tool(
    'delete_task',
    'Supprime une tache.',
    { id: z.string().describe('ID de la tache') },
    async ({ id }) => {
      const tasks = await ds.load('tasks');
      const idx = tasks.findIndex(t => t.id === id);
      if (idx === -1) return text({ error: 'Tache introuvable' });
      const removed = tasks.splice(idx, 1)[0];
      await ds.save('tasks', tasks);
      return text({ message: `Tache "${removed.title}" supprimee` });
    }
  );

  // ─── TIMER ─────────────────────────────────────────────────

  server.tool(
    'get_timer_sessions',
    'Liste les sessions timer/pomodoro.',
    { limit: z.number().optional().describe('Max resultats') },
    async ({ limit }) => {
      const sessions = await ds.load('timerSessions');
      return text({ total: sessions.length, sessions: sessions.slice(-(limit || 50)).reverse() });
    }
  );

  server.tool(
    'create_timer_session',
    'Enregistre une session timer.',
    {
      duration: z.number().describe('Duree en secondes'),
      taskId: z.string().optional().describe('ID tache liee'),
      type: z.enum(['focus', 'break']).optional().describe('Type de session')
    },
    async ({ duration, taskId, type }) => {
      const session = { id: gid(), taskId: taskId || null, duration, type: type || 'focus', startedAt: new Date(Date.now() - duration * 1000).toISOString(), completedAt: new Date().toISOString() };
      const sessions = await ds.load('timerSessions');
      sessions.push(session);
      await ds.save('timerSessions', sessions);
      if (taskId && type !== 'break') {
        const tasks = await ds.load('tasks');
        const t = tasks.find(x => x.id === taskId);
        if (t) { t.totalFocusTime = (t.totalFocusTime || 0) + duration; await ds.save('tasks', tasks); }
      }
      return text({ message: `Session de ${Math.round(duration / 60)} min enregistree`, session });
    }
  );

  // ─── STATS / GAMIFICATION ──────────────────────────────────

  server.tool(
    'get_stats',
    'KPIs : projets, publications, streak, audience, gamification.',
    {},
    async () => {
      const stats = await ds.load('stats');
      const projects = await ds.load('projects');
      const ideas = await ds.load('ideas');
      const profile = await ds.load('profile');
      const settings = await ds.load('settings');
      let totalCascade = 0;
      projects.forEach(p => { if (p.cascade) totalCascade += p.cascade.filter(c => c.status === 'publie').length; });
      const pillarDist = {};
      Object.keys(PILLAR_LABELS).forEach(k => { pillarDist[k] = { label: PILLAR_LABELS[k], count: projects.filter(p => p.pillar === k).length }; });
      return text({ audience: stats, goals: settings.goals || {}, productivity: { totalProjects: projects.length, published: projects.filter(p => p.status === 'publie').length, inProgress: projects.filter(p => p.status === 'en_cours').length, totalCascadePublished: totalCascade, totalIdeas: ideas.length, unusedIdeas: ideas.filter(i => !i.used && !i.usedInProject).length }, pillarDistribution: pillarDist, gamification: { level: profile.level || 1, xp: profile.xp || 0, streak: profile.streak || 0 } });
    }
  );

  server.tool(
    'get_quests',
    'Quetes quotidiennes avec progression.',
    {},
    async () => {
      const q = await ensureQuests();
      const profile = await ds.load('profile');
      return text({ date: q.date, quests: (q.items || []).map(x => ({ id: x.id, title: x.title, xp: x.xp, done: !!x.done })), profile: { level: profile.level || 1, xp: profile.xp || 0, streak: profile.streak || 0 } });
    }
  );

  server.tool(
    'complete_quest',
    'Complete une quete et attribue les XP.',
    { questId: z.string().describe('ID de la quete') },
    async ({ questId }) => {
      const q = await ensureQuests();
      const quest = (q.items || []).find(x => x.id === questId);
      if (!quest) return text({ error: 'Quete introuvable' });
      if (quest.done) return text({ error: 'Deja completee' });
      quest.done = true; quest.progress = quest.target;
      const profile = await ds.load('profile');
      profile.xp = (profile.xp || 0) + quest.xp;
      profile.totalQuests = (profile.totalQuests || 0) + 1;
      while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; }
      let bonus = 0;
      if ((q.items || []).every(x => x.done) && !q.bonusCompleted) { q.bonusCompleted = true; bonus = 200; profile.xp += bonus; profile.streak = (profile.streak || 0) + 1; while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; } }
      await ds.save('quests', q);
      await ds.save('profile', profile);
      return text({ message: `+${quest.xp} XP${bonus ? ` + ${bonus} XP bonus` : ''}`, profile: { level: profile.level, xp: profile.xp, streak: profile.streak } });
    }
  );

  server.tool(
    'get_calendar',
    'Calendrier de la semaine avec projets planifies.',
    {},
    async () => {
      const calendar = await ds.load('calendar');
      const projects = await ds.load('projects');
      const wk = weekNum();
      return text({ currentWeek: wk, calendarData: calendar, weekProjects: projects.filter(p => (p.week || p.weekNumber) === wk).map(p => ({ id: p.id, title: p.title, pillar: p.pillar, status: p.status, cascade: (p.cascade || []).map(c => ({ label: c.label, platform: c.platform, status: c.status })) })) });
    }
  );

  server.tool(
    'get_profile',
    'Profil : XP, niveau, streak, achievements.',
    {},
    async () => {
      const profile = await ds.load('profile');
      const titles = ['Debutant', 'Apprenti', 'Createur', 'Producteur', 'Stratege', 'Expert', 'Maitre', 'Legende'];
      return text({ ...profile, levelTitle: titles[Math.min((profile.level || 1) - 1, titles.length - 1)], xpForNextLevel: (profile.level || 1) * 100 });
    }
  );

  server.tool(
    'add_xp',
    'Ajoute des XP avec level-up automatique.',
    {
      amount: z.number().describe('Nombre de XP a ajouter'),
      reason: z.string().optional().describe('Raison')
    },
    async ({ amount, reason }) => {
      const profile = await ds.load('profile');
      const oldLvl = profile.level || 1;
      profile.xp = (profile.xp || 0) + amount;
      while (profile.xp >= (profile.level || 1) * 100) { profile.xp -= (profile.level || 1) * 100; profile.level = (profile.level || 1) + 1; }
      await ds.save('profile', profile);
      return text({ message: `+${amount} XP${profile.level > oldLvl ? ' — LEVEL UP ! Niveau ' + profile.level : ''}`, profile });
    }
  );

  server.tool(
    'search_content',
    'Recherche projets et idees par mot-cle.',
    { query: z.string().describe('Terme de recherche') },
    async ({ query }) => {
      const q = query.toLowerCase();
      const projects = (await ds.load('projects')).filter(p => [p.title, p.pillar, p.notes, p.status].filter(Boolean).join(' ').toLowerCase().includes(q));
      const ideas = (await ds.load('ideas')).filter(i => [i.title, i.pillar, i.format].filter(Boolean).join(' ').toLowerCase().includes(q));
      return text({ query, totalResults: projects.length + ideas.length, projects: projects.map(p => ({ type: 'project', id: p.id, title: p.title, pillar: p.pillar, status: p.status })), ideas: ideas.map(i => ({ type: 'idea', id: i.id, title: i.title, pillar: i.pillar, format: i.format })) });
    }
  );

  server.tool(
    'get_settings',
    'Parametres (objectifs KPI, cles API masquees).',
    {},
    async () => {
      const s = await ds.load('settings');
      const masked = { ...s };
      ['openrouterApiKey', 'falApiKey', 'youtubeApiKey', 'backendApiKey'].forEach(k => { if (masked[k]) masked[k] = '***' + masked[k].slice(-4); });
      return text(masked);
    }
  );

  server.tool(
    'update_settings',
    'Met a jour les parametres.',
    {
      goals: z.record(z.any()).optional().describe('Objectifs KPI'),
      name: z.string().optional().describe('Nom utilisateur')
    },
    async ({ goals, name }) => {
      const s = await ds.load('settings');
      if (goals) s.goals = { ...(s.goals || {}), ...goals };
      if (name) s.name = name;
      await ds.save('settings', s);
      return text({ message: 'Parametres mis a jour' });
    }
  );

  return server;
}

// ═════════════════════════════════════════════════════════════
// Express Server
// ═════════════════════════════════════════════════════════════

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'Authorization', 'Mcp-Session-Id'],
  exposedHeaders: ['Mcp-Session-Id']
}));

app.use(express.json({ limit: '5mb' }));

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString().slice(11,19)}] ${req.method} ${req.path} accept=${req.headers.accept || '-'}`);
  if (req.method === 'POST' && req.body) console.log(`  body: ${JSON.stringify(req.body).substring(0, 200)}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'tribal-flow-mcp', version: '2.0.0', tools: 25, uptime: Math.round(process.uptime()) });
});

// ---------------------------------------------------------------
// POST / — MCP Streamable HTTP (stateless, SDK-based)
// ---------------------------------------------------------------
app.post('/', async (req, res) => {
  try {
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless — pas de session
    });

    res.on('close', () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('[MCP] Erreur:', error.message);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      });
    }
  }
});

// ---------------------------------------------------------------
// GET / — Non supporte en mode stateless
// ---------------------------------------------------------------
app.get('/', (req, res) => {
  res.status(405).json({
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: 'Method not allowed. Use POST for MCP requests. This server runs in stateless mode.',
    },
    id: null,
  });
});

// ---------------------------------------------------------------
// DELETE / — Non supporte en mode stateless
// ---------------------------------------------------------------
app.delete('/', (req, res) => {
  res.status(405).json({
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: 'Session management not supported in stateless mode.',
    },
    id: null,
  });
});

app.listen(PORT, () => {
  console.log(`\n  ╔═══════════════════════════════════════════╗`);
  console.log(`  ║  TRIBAL FLOW MCP — Remote Server (SDK)    ║`);
  console.log(`  ║  Port: ${PORT}  |  Tools: 25  |  v2.0.0     ║`);
  console.log(`  ║  Stateless • Claude.ai compatible         ║`);
  console.log(`  ╚═══════════════════════════════════════════╝\n`);
});
