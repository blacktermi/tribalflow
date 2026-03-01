/**
 * Service d'abstraction des données — Tribal Flow
 * Utilise des fichiers JSON comme stockage (prêt pour migration MongoDB)
 *
 * Chaque "collection" correspond à un fichier JSON dans le répertoire data/
 * Structure conçue pour être facilement remplacée par un driver MongoDB
 */

const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class DataService {
  /**
   * @param {string} dataDir - Chemin vers le répertoire de données
   */
  constructor(dataDir) {
    this.dataDir = dataDir;
    this._ensureDataDir();
  }

  // ==========================================
  // Méthodes génériques (CRUD de base)
  // ==========================================

  /**
   * S'assure que le répertoire de données existe
   */
  async _ensureDataDir() {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
    } catch (err) {
      console.error('[DataService] Erreur création répertoire data:', err.message);
    }
  }

  /**
   * Charge une collection depuis un fichier JSON
   * @param {string} collection - Nom de la collection (sans extension)
   * @returns {Promise<any>} Données de la collection
   */
  async load(collection) {
    const filePath = path.join(this.dataDir, `${collection}.json`);
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(raw);
    } catch (err) {
      // Si le fichier n'existe pas, retourner la structure par défaut
      if (err.code === 'ENOENT') {
        return this._getDefaultData(collection);
      }
      throw err;
    }
  }

  /**
   * Sauvegarde une collection dans un fichier JSON
   * @param {string} collection - Nom de la collection
   * @param {any} data - Données à sauvegarder
   */
  async save(collection, data) {
    const filePath = path.join(this.dataDir, `${collection}.json`);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  /**
   * Retourne les données par défaut pour une collection vide
   * @param {string} collection - Nom de la collection
   * @returns {any}
   */
  _getDefaultData(collection) {
    const defaults = {
      projects: [],
      ideas: [],
      tasks: [],
      timerSessions: [],
      calendar: { events: [], weeks: {} },
      stats: {
        totalProjects: 0,
        completedProjects: 0,
        totalIdeas: 0,
        weeklyOutput: 0,
        pillars: {
          education: 0,
          motivation: 0,
          storytelling: 0,
          dev_tech: 0
        }
      },
      profile: {
        name: 'Joseph Kakou',
        level: 1,
        xp: 0,
        xpToNextLevel: 100,
        title: 'Recrue Créative',
        streak: 0,
        badges: [],
        history: []
      },
      quests: {
        daily: [],
        lastGenerated: null
      },
      settings: {
        theme: 'dark',
        language: 'fr',
        notifications: true,
        autoSave: true,
        weekStartDay: 'monday',
        defaultPillar: 'education'
      }
    };
    return defaults[collection] || {};
  }

  // ==========================================
  // Projets
  // ==========================================

  /**
   * Récupère tous les projets avec filtrage optionnel
   * @param {Object} filters - Filtres (status, pillar)
   * @returns {Promise<Array>}
   */
  async getProjects(filters = {}) {
    let projects = await this.load('projects');

    if (filters.status) {
      projects = projects.filter(p => p.status === filters.status);
    }
    if (filters.pillar) {
      projects = projects.filter(p => p.pillar === filters.pillar);
    }

    // Tri par date de création décroissante
    projects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return projects;
  }

  /**
   * Récupère un projet par son ID
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async getProject(id) {
    const projects = await this.load('projects');
    return projects.find(p => p.id === id) || null;
  }

  /**
   * Crée un nouveau projet avec cascade et checklist auto-générées
   * @param {Object} data - { title, pillar, weekNumber?, notes? }
   * @returns {Promise<Object>} Le projet créé
   */
  async createProject({ title, pillar, weekNumber, notes }) {
    const projects = await this.load('projects');

    // Générer le numéro de semaine actuel si non fourni
    const now = new Date();
    const currentWeek = weekNumber || this._getWeekNumber(now);

    const project = {
      id: uuidv4(),
      title,
      pillar: pillar || 'education',
      weekNumber: currentWeek,
      notes: notes || '',
      status: 'idee',
      progress: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),

      // Cascade de contenu auto-générée (7 éléments)
      cascade: [
        { type: 'youtube_long', label: 'Vidéo YouTube (15-25 min)', platform: 'youtube', status: 'a_faire' },
        { type: 'short_1', label: 'Short #1 — Moment fort', platform: 'multi', status: 'a_faire' },
        { type: 'short_2', label: 'Short #2 — Tip / Astuce', platform: 'multi', status: 'a_faire' },
        { type: 'carrousel', label: 'Carrousel éducatif', platform: 'instagram', status: 'a_faire' },
        { type: 'post_fb', label: 'Post long texte', platform: 'facebook', status: 'a_faire' },
        { type: 'story_teaser', label: 'Story teaser', platform: 'instagram', status: 'a_faire' },
        { type: 'story_bts', label: 'Story BTS', platform: 'instagram', status: 'a_faire' }
      ],

      // Checklist de production auto-générée (8 éléments)
      checklist: [
        { id: 'script', label: 'Script', done: false },
        { id: 'tournage', label: 'Tournage', done: false },
        { id: 'montage', label: 'Montage', done: false },
        { id: 'miniature', label: 'Miniature', done: false },
        { id: 'seo', label: 'SEO & Tags', done: false },
        { id: 'shorts', label: 'Shorts découpés', done: false },
        { id: 'carrousel', label: 'Carrousel', done: false },
        { id: 'post_fb', label: 'Post Facebook', done: false }
      ]
    };

    projects.push(project);
    await this.save('projects', projects);
    return project;
  }

  /**
   * Met à jour un projet existant
   * @param {string} id - ID du projet
   * @param {Object} updates - Champs à mettre à jour
   * @returns {Promise<Object|null>}
   */
  async updateProject(id, updates) {
    const projects = await this.load('projects');
    const index = projects.findIndex(p => p.id === id);

    if (index === -1) return null;

    // Protéger les champs immuables
    delete updates.id;
    delete updates.createdAt;

    projects[index] = {
      ...projects[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Recalculer la progression si cascade ou checklist modifiée
    projects[index].progress = this._calculateProgress(projects[index]);

    await this.save('projects', projects);
    return projects[index];
  }

  /**
   * Supprime un projet
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async deleteProject(id) {
    const projects = await this.load('projects');
    const filtered = projects.filter(p => p.id !== id);

    if (filtered.length === projects.length) return false;

    await this.save('projects', filtered);
    return true;
  }

  /**
   * Met à jour le statut d'un élément de la cascade
   * @param {string} projectId
   * @param {number} cascadeIndex
   * @param {string} status
   * @returns {Promise<Object|null>}
   */
  async updateCascadeItem(projectId, cascadeIndex, status) {
    const projects = await this.load('projects');
    const project = projects.find(p => p.id === projectId);

    if (!project) return null;
    if (!project.cascade[cascadeIndex]) return null;

    project.cascade[cascadeIndex].status = status;
    project.updatedAt = new Date().toISOString();
    project.progress = this._calculateProgress(project);

    await this.save('projects', projects);
    return project;
  }

  /**
   * Bascule l'état d'un élément de la checklist
   * @param {string} projectId
   * @param {string} checkId
   * @param {boolean} done
   * @returns {Promise<Object|null>}
   */
  async toggleChecklistItem(projectId, checkId, done) {
    const projects = await this.load('projects');
    const project = projects.find(p => p.id === projectId);

    if (!project) return null;

    const item = project.checklist.find(c => c.id === checkId);
    if (!item) return null;

    item.done = done;
    project.updatedAt = new Date().toISOString();
    project.progress = this._calculateProgress(project);

    await this.save('projects', projects);
    return project;
  }

  /**
   * Ajoute un script généré à un projet
   * @param {string} projectId
   * @param {Object} scriptData - { id, format, platform, platformLabel, model, content, createdAt, tokenCount }
   * @returns {Promise<Object|null>}
   */
  async addScript(projectId, scriptData) {
    const projects = await this.load('projects');
    const project = projects.find(p => p.id === projectId);
    if (!project) return null;

    if (!project.scripts) project.scripts = [];
    project.scripts.push(scriptData);
    project.updatedAt = new Date().toISOString();

    await this.save('projects', projects);
    return project;
  }

  /**
   * Supprime un script d'un projet
   * @param {string} projectId
   * @param {string} scriptId
   * @returns {Promise<Object|null>}
   */
  async deleteScript(projectId, scriptId) {
    const projects = await this.load('projects');
    const project = projects.find(p => p.id === projectId);
    if (!project || !project.scripts) return null;

    const idx = project.scripts.findIndex(s => s.id === scriptId);
    if (idx === -1) return null;

    project.scripts.splice(idx, 1);
    project.updatedAt = new Date().toISOString();

    await this.save('projects', projects);
    return project;
  }

  /**
   * Calcule la progression d'un projet (cascade + checklist)
   * @param {Object} project
   * @returns {number} Pourcentage 0-100
   */
  _calculateProgress(project) {
    const cascadeDone = project.cascade.filter(c => c.status === 'termine').length;
    const checklistDone = project.checklist.filter(c => c.done).length;
    const total = project.cascade.length + project.checklist.length;

    if (total === 0) return 0;
    return Math.round(((cascadeDone + checklistDone) / total) * 100);
  }

  /**
   * Retourne le numéro de semaine ISO
   * @param {Date} date
   * @returns {number}
   */
  _getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  // ==========================================
  // Idées
  // ==========================================

  /**
   * Récupère toutes les idées avec filtrage optionnel
   * @param {Object} filters - { pillar, potential, unused, search }
   * @returns {Promise<Array>}
   */
  async getIdeas(filters = {}) {
    let ideas = await this.load('ideas');

    if (filters.pillar) {
      ideas = ideas.filter(i => i.pillar === filters.pillar);
    }
    if (filters.potential) {
      ideas = ideas.filter(i => i.potential === filters.potential);
    }
    if (filters.unused === 'true' || filters.unused === true) {
      ideas = ideas.filter(i => !i.usedInProject);
    }
    if (filters.search) {
      const query = filters.search.toLowerCase();
      ideas = ideas.filter(i =>
        i.title.toLowerCase().includes(query) ||
        (i.category && i.category.toLowerCase().includes(query))
      );
    }

    // Tri par date de création décroissante
    ideas.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return ideas;
  }

  /**
   * Récupère une idée par son ID
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async getIdea(id) {
    const ideas = await this.load('ideas');
    return ideas.find(i => i.id === id) || null;
  }

  /**
   * Crée une nouvelle idée
   * @param {Object} data - { title, pillar, format, potential, category }
   * @returns {Promise<Object>}
   */
  async createIdea({ title, pillar, format, potential, category }) {
    const ideas = await this.load('ideas');
    const now = new Date();

    const idea = {
      id: uuidv4(),
      title,
      pillar: pillar || 'education',
      format: format || 'video',
      potential: potential || 'moyen',
      category: category || '',
      usedInProject: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    ideas.push(idea);
    await this.save('ideas', ideas);
    return idea;
  }

  /**
   * Met à jour une idée existante
   * @param {string} id
   * @param {Object} updates
   * @returns {Promise<Object|null>}
   */
  async updateIdea(id, updates) {
    const ideas = await this.load('ideas');
    const index = ideas.findIndex(i => i.id === id);

    if (index === -1) return null;

    delete updates.id;
    delete updates.createdAt;

    ideas[index] = {
      ...ideas[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await this.save('ideas', ideas);
    return ideas[index];
  }

  /**
   * Supprime une idée
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async deleteIdea(id) {
    const ideas = await this.load('ideas');
    const filtered = ideas.filter(i => i.id !== id);

    if (filtered.length === ideas.length) return false;

    await this.save('ideas', filtered);
    return true;
  }

  // ==========================================
  // Calendrier
  // ==========================================

  /**
   * Récupère les données du calendrier
   * @returns {Promise<Object>}
   */
  async getCalendar() {
    return await this.load('calendar');
  }

  /**
   * Met à jour les données du calendrier
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async updateCalendar(data) {
    const current = await this.load('calendar');
    const updated = { ...current, ...data };
    await this.save('calendar', updated);
    return updated;
  }

  // ==========================================
  // Statistiques
  // ==========================================

  /**
   * Récupère les statistiques
   * @returns {Promise<Object>}
   */
  async getStats() {
    const stats = await this.load('stats');

    // Enrichir avec les stats calculées en temps réel
    const projects = await this.load('projects');
    const ideas = await this.load('ideas');

    stats.totalProjects = projects.length;
    stats.completedProjects = projects.filter(p => p.status === 'termine').length;
    stats.totalIdeas = ideas.length;
    stats.unusedIdeas = ideas.filter(i => !i.usedInProject).length;

    // Compter par pilier
    stats.pillars = {
      education: projects.filter(p => p.pillar === 'education').length,
      motivation: projects.filter(p => p.pillar === 'motivation').length,
      storytelling: projects.filter(p => p.pillar === 'storytelling').length,
      dev_tech: projects.filter(p => p.pillar === 'dev_tech').length
    };

    return stats;
  }

  /**
   * Met à jour les statistiques
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async updateStats(data) {
    const current = await this.load('stats');
    const updated = { ...current, ...data };
    await this.save('stats', updated);
    return updated;
  }

  // ==========================================
  // Profil
  // ==========================================

  /**
   * Récupère le profil utilisateur
   * @returns {Promise<Object>}
   */
  async getProfile() {
    return await this.load('profile');
  }

  /**
   * Met à jour le profil utilisateur
   * @param {Object} updates
   * @returns {Promise<Object>}
   */
  async updateProfile(updates) {
    const profile = await this.load('profile');
    const updated = { ...profile, ...updates };
    await this.save('profile', updated);
    return updated;
  }

  /**
   * Ajoute de l'XP au profil et gère le passage de niveau
   * @param {number} amount - Quantité d'XP à ajouter
   * @param {string} reason - Raison de l'ajout
   * @returns {Promise<Object>} Profil mis à jour + infos de level up
   */
  async addXP(amount, reason = '') {
    const profile = await this.load('profile');
    const previousLevel = profile.level;

    profile.xp += amount;

    // Historique des gains d'XP
    if (!profile.history) profile.history = [];
    profile.history.push({
      amount,
      reason,
      date: new Date().toISOString()
    });

    // Limiter l'historique aux 100 dernières entrées
    if (profile.history.length > 100) {
      profile.history = profile.history.slice(-100);
    }

    // Système de passage de niveau
    // Formule : XP requis = 100 * niveau (ex: niveau 2 = 200 XP)
    let leveledUp = false;
    while (profile.xp >= profile.xpToNextLevel) {
      profile.xp -= profile.xpToNextLevel;
      profile.level += 1;
      profile.xpToNextLevel = 100 * profile.level;
      leveledUp = true;
    }

    // Mettre à jour le titre selon le niveau
    profile.title = this._getLevelTitle(profile.level);

    await this.save('profile', profile);

    return {
      ...profile,
      leveledUp,
      previousLevel,
      xpGained: amount
    };
  }

  /**
   * Retourne le titre correspondant au niveau
   * @param {number} level
   * @returns {string}
   */
  _getLevelTitle(level) {
    const titles = [
      { min: 1, title: 'Recrue Créative' },
      { min: 3, title: 'Apprenti Créateur' },
      { min: 5, title: 'Créateur Confirmé' },
      { min: 8, title: 'Stratège de Contenu' },
      { min: 12, title: 'Maître de la Cascade' },
      { min: 15, title: 'Légende Tribale' },
      { min: 20, title: 'Architecte du Flow' },
      { min: 25, title: 'Commandeur Suprême' }
    ];

    let title = titles[0].title;
    for (const t of titles) {
      if (level >= t.min) title = t.title;
    }
    return title;
  }

  // ==========================================
  // Quêtes (Gamification)
  // ==========================================

  /**
   * Récupère les quêtes du jour
   * @returns {Promise<Object>}
   */
  async getQuests() {
    const quests = await this.load('quests');
    const today = new Date().toISOString().split('T')[0];

    // Regénérer les quêtes quotidiennes si nécessaire
    if (quests.lastGenerated !== today) {
      quests.daily = this._generateDailyQuests();
      quests.lastGenerated = today;
      await this.save('quests', quests);
    }

    return quests;
  }

  /**
   * Sauvegarde les quêtes
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async saveQuests(data) {
    await this.save('quests', data);
    return data;
  }

  /**
   * Marque une quête comme complétée
   * @param {string} questId
   * @returns {Promise<Object|null>}
   */
  async completeQuest(questId) {
    const quests = await this.load('quests');
    const quest = quests.daily.find(q => q.id === questId);

    if (!quest) return null;
    if (quest.completed) return quest;

    quest.completed = true;
    quest.completedAt = new Date().toISOString();

    await this.save('quests', quests);

    // Ajouter l'XP de la quête au profil
    if (quest.xpReward) {
      await this.addXP(quest.xpReward, `Quête complétée : ${quest.title}`);
    }

    return quest;
  }

  /**
   * Génère les quêtes quotidiennes
   * @returns {Array}
   */
  _generateDailyQuests() {
    const questPool = [
      { title: 'Créer un nouveau projet', xpReward: 20, type: 'creation' },
      { title: 'Ajouter 3 idées au backlog', xpReward: 15, type: 'ideation' },
      { title: 'Compléter un script', xpReward: 25, type: 'production' },
      { title: 'Finir un montage', xpReward: 30, type: 'production' },
      { title: 'Publier un Short', xpReward: 20, type: 'publication' },
      { title: 'Planifier la semaine prochaine', xpReward: 15, type: 'planification' },
      { title: 'Optimiser le SEO d\'une vidéo', xpReward: 10, type: 'optimisation' },
      { title: 'Créer une miniature', xpReward: 15, type: 'production' },
      { title: 'Rédiger un post Facebook', xpReward: 10, type: 'publication' },
      { title: 'Créer un carrousel Instagram', xpReward: 15, type: 'publication' }
    ];

    // Sélectionner 3 quêtes aléatoires
    const shuffled = questPool.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3).map((quest, index) => ({
      id: `quest_${Date.now()}_${index}`,
      ...quest,
      completed: false,
      completedAt: null
    }));
  }

  // ==========================================
  // Paramètres
  // ==========================================

  /**
   * Récupère les paramètres
   * @returns {Promise<Object>}
   */
  async getSettings() {
    return await this.load('settings');
  }

  /**
   * Met à jour les paramètres
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async updateSettings(data) {
    const settings = await this.load('settings');
    const updated = { ...settings, ...data };
    await this.save('settings', updated);
    return updated;
  }

  // ==========================================
  // Recherche globale
  // ==========================================

  /**
   * Recherche dans les projets et les idées
   * @param {string} query - Terme de recherche
   * @returns {Promise<Object>} Résultats groupés par type
   */
  async search(query) {
    if (!query || query.trim().length === 0) {
      return { projects: [], ideas: [], total: 0 };
    }

    const q = query.toLowerCase().trim();

    const projects = await this.load('projects');
    const ideas = await this.load('ideas');

    const matchedProjects = projects.filter(p =>
      p.title.toLowerCase().includes(q) ||
      (p.notes && p.notes.toLowerCase().includes(q)) ||
      (p.pillar && p.pillar.toLowerCase().includes(q))
    );

    const matchedIdeas = ideas.filter(i =>
      i.title.toLowerCase().includes(q) ||
      (i.category && i.category.toLowerCase().includes(q)) ||
      (i.pillar && i.pillar.toLowerCase().includes(q))
    );

    return {
      projects: matchedProjects,
      ideas: matchedIdeas,
      total: matchedProjects.length + matchedIdeas.length
    };
  }
}

module.exports = DataService;
