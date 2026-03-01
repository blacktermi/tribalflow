// ============================================================================
// Tribal Flow — Content Command Center
// Renderer logic (app.js) — Glassmorphism Rewrite + Gamification
// ============================================================================

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let state = {
  currentView: 'dashboard',
  projects: [],
  ideas: [],
  calendar: {},
  stats: { youtube: 0, instagram: 0, tiktok: 0, facebook: 0, x: 0, threads: 0 },
  settings: {
    name: '',
    theme: '',
    goals: { youtube: 0, instagram: 0, tiktok: 0, facebook: 0, x: 0, threads: 0 }
  },
  calendarWeekOffset: 0,
  selectedProject: null,
  profile: { xp: 0, level: 1, streak: 0, lastActiveDate: null, achievements: [] },
  quests: { date: null, items: [], allCompleted: false },
  studioThumbnails: [],
  tasks: [],
  timerSessions: [],
  activeTimer: { taskId: null, type: 'focus', duration: 1500, remaining: 1500, intervalId: null, isRunning: false, startedAt: null },
  pomodoroSettings: { focusDuration: 1500, shortBreak: 300, longBreak: 900, sessionsBeforeLong: 4, currentSessionCount: 0 },
  soundEnabled: true,
  notifEnabled: true,
  reminderTime: '09:00',
  _questFlags: {
    projectCreated: false,
    checklistCount: 0,
    contentPublished: false,
    ideaAdded: false,
    cascadeChanged: 0,
    calendarViewed: false,
    kpisUpdated: false,
    cascadeCompleted: false
  }
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateId() {
  return 'tf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function escapeHtml(text) {
  if (!text) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, c => map[c]);
}

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function getCurrentWeekNumber() {
  return getWeekNumber(new Date());
}

function getMondayOfWeek(offset) {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setDate(monday.getDate() + (offset * 7));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getWeekDates(offset) {
  const monday = getMondayOfWeek(offset);
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function formatDate(date) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

function getPlatformIcon(platform) {
  const icons = {
    youtube: 'youtube',
    instagram: 'instagram',
    facebook: 'facebook',
    tiktok: 'music-2',
    x: 'twitter',
    threads: 'at-sign',
    multi: 'share-2'
  };
  return icons[platform] || 'globe';
}

// ---------------------------------------------------------------------------
// Script Generation — Constantes & Helpers
// ---------------------------------------------------------------------------

const SCRIPT_PLATFORMS = {
  youtube_long:    { format: 'long',  label: 'YouTube Long',     icon: 'youtube',  color: '#FF0000' },
  youtube_short:   { format: 'short', label: 'YouTube Shorts',   icon: 'youtube',  color: '#FF0000' },
  tiktok:          { format: 'short', label: 'TikTok',           icon: 'music-2',  color: '#00F2EA' },
  instagram_reel:  { format: 'short', label: 'Instagram Reels',  icon: 'instagram',color: '#E1306C' },
  facebook_short:  { format: 'short', label: 'Facebook Short',   icon: 'facebook', color: '#1877F2' }
};

const DEFAULT_PROMPTS = {
  system: `Tu es un scriptwriter professionnel spécialisé dans le contenu tech, IA et entrepreneuriat en Afrique francophone.
Tu travailles pour Tribal Enterprises (Abidjan, Côte d'Ivoire), une entreprise dirigée par Joseph Kakou qui crée du contenu éducatif sur la technologie, l'intelligence artificielle et le business digital.

Règles strictes :
- Écris TOUJOURS en français
- Adapte ton langage au contexte africain francophone (expressions naturelles, références locales pertinentes)
- Inclus des exemples concrets et applicables
- Privilégie un ton authentique, ni trop formel ni trop familier
- Structure clairement le script avec des indications de mise en scène [VISUEL], [VOIX OFF], [TEXTE ÉCRAN]
- Indique les timecodes estimés entre parenthèses
- Le script doit être prêt à tourner tel quel`,

  youtube_long: `Génère un script complet pour une vidéo YouTube longue (15-25 minutes).

Structure obligatoire :
1. **HOOK** (0:00-0:30) — Accroche percutante qui crée de la curiosité.
2. **INTRO** (0:30-1:30) — Présentation du sujet, promesse de valeur, rappel de s'abonner.
3. **CHAPITRE 1** (1:30-6:00) — Premier point majeur avec exemples concrets.
4. **CHAPITRE 2** (6:00-11:00) — Deuxième point majeur, démonstrations ou tutoriel.
5. **CHAPITRE 3** (11:00-16:00) — Troisième point, cas pratiques ou comparaisons.
6. **CHAPITRE 4** (16:00-20:00) — Point avancé, astuces pro, ou vision futur.
7. **CONCLUSION + CTA** (20:00-22:00) — Résumé, call-to-action fort, teaser prochaine vidéo.

Optimisations YouTube :
- Propose 3 titres SEO optimisés
- Propose une description YouTube (2-3 paragraphes + hashtags)
- Suggère 5 chapitres YouTube avec timecodes
- Le hook doit maximiser la rétention dans les 30 premières secondes`,

  youtube_short: `Génère un script pour un YouTube Short (< 60 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK** (0:00-0:02) — Accroche IMMÉDIATE dès la première seconde.
2. **CONTENU** (0:02-0:45) — Développement rapide, un seul point fort, rythme soutenu.
3. **PAYOFF** (0:45-0:58) — Chute, révélation ou résultat. Doit donner envie de revoir.

Optimisations Shorts :
- Rythme : une nouvelle info toutes les 5-8 secondes
- Texte écran obligatoire pour chaque point clé
- Format pensé pour le replay (loop-friendly)
- Pas d'intro longue, CTA discret en fin`,

  tiktok: `Génère un script pour TikTok (15-60 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK** (0:00-0:03) — Pattern interrupt. Commence par "POV:", "Ce truc que personne ne te dit sur...", etc.
2. **STORY** (0:03-0:40) — Storytelling rapide ou démonstration. Ton décontracté et authentique.
3. **TWIST/CTA** (0:40-0:55) — Chute inattendue ou call-to-action engageant.

Optimisations TikTok :
- Ton conversationnel, comme si tu parlais à un ami
- Intègre les trends actuelles
- Loop-friendly : la fin doit donner envie de revoir le début
- Suggère 5 hashtags pertinents`,

  instagram_reel: `Génère un script pour un Instagram Reel (30-90 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK VISUEL** (0:00-0:03) — Accroche esthétique. Transition ou texte animé.
2. **VALEUR** (0:03-0:60) — Contenu éducatif ou inspirant avec texte écran stylé.
3. **CTA** (0:60-0:85) — Engagement (sauvegarde, partage, commentaire).

Optimisations Instagram :
- Esthétique premium : chaque frame "screenshot-worthy"
- Propose un design de cover frame
- Caption Instagram complète (texte + emojis + hashtags + CTA)
- Optimisé pour les sauvegardes`,

  facebook_short: `Génère un script pour une vidéo courte Facebook (30-90 secondes).

Structure obligatoire :
1. **HOOK MUET** (0:00-0:05) — Accroche qui fonctionne SANS son (auto-play muet).
2. **DÉVELOPPEMENT** (0:05-0:60) — Contenu clair avec sous-titres intégrés.
3. **CTA SOCIAL** (0:60-0:85) — Incite au partage et aux commentaires.

Optimisations Facebook :
- SOUS-TITRES OBLIGATOIRES (85% des vidéos vues sans son)
- Format "problème → solution" qui donne envie de tagger quelqu'un
- Propose un texte de publication Facebook (accroche + question ouverte)`,

  // --- Prompts Descriptions ---
  desc_youtube_long: `Génère une description complète et optimisée SEO pour une vidéo YouTube longue (15-25 min).

Structure obligatoire :
1. **Accroche** (2-3 lignes) — Résumé percutant qui donne envie de regarder. Inclure le mot-clé principal.
2. **Description détaillée** (1-2 paragraphes) — Contexte, ce que le viewer va apprendre, pourquoi c'est important.
3. **Chapitres/Timestamps** — Liste formatée (00:00 - Titre) pour la navigation.
4. **Liens utiles** — Section avec placeholders [LIEN OUTIL], [LIEN RESSOURCE].
5. **À propos** — Courte bio + liens réseaux sociaux (placeholders).
6. **Tags/Hashtags** — 5-8 hashtags pertinents.

Optimisations :
- Les 150 premiers caractères sont critiques (visibles avant "Afficher plus")
- Mots-clés naturellement intégrés (pas de keyword stuffing)
- Propose 5 tags YouTube (pas les hashtags, les tags backend)`,

  desc_youtube_short: `Génère une description courte pour un YouTube Short.

Structure :
- 1-2 lignes d'accroche maximum (les Shorts affichent très peu de texte)
- 3-5 hashtags ciblés dont #Shorts
- Un CTA court ("Abonne-toi pour plus !")

Garde ça ultra-concis, le texte est secondaire sur les Shorts.`,

  desc_tiktok: `Génère une caption TikTok optimisée pour l'engagement.

Structure :
- **Hook textuel** (1 ligne) — Accroche qui complète la vidéo, pas qui la répète
- **Contexte** (1-2 lignes optionnelles)
- **CTA** — Question ouverte ou appel à l'action pour les commentaires
- **Hashtags** — 5-8 hashtags (mix trending + niche)

Règles TikTok :
- Max 2200 caractères mais viser 100-150 pour l'engagement optimal
- Le premier mot doit accrocher (pas de "Salut" ou "Bonjour")
- Emojis autorisés mais avec parcimonie`,

  desc_instagram_reel: `Génère une caption Instagram Reels optimisée.

Structure :
- **Accroche** (1 ligne avant le "...plus") — Les 125 premiers caractères sont visibles
- **Corps** (2-4 lignes) — Valeur ajoutée, contexte, storytelling court
- **CTA** — "Sauvegarde ce reel", "Partage à quelqu'un qui...", "Commente [emoji]"
- **Hashtags** — 10-15 hashtags (mix volume élevé + niche + localisation)

Règles Instagram :
- Sauts de ligne avec des points invisibles entre les paragraphes
- Emojis en début de ligne pour la lisibilité
- Les 3 premiers hashtags sont les plus importants`,

  desc_facebook_short: `Génère un texte de publication Facebook pour accompagner une vidéo courte.

Structure :
- **Accroche** (1-2 lignes) — Question ou affirmation qui arrête le scroll
- **Corps** (2-3 lignes) — Contexte rapide, pourquoi regarder cette vidéo
- **CTA social** — Inciter au partage ("Tague quelqu'un qui...") ou au commentaire ("Tu es d'accord ?")
- **Emojis** — Utilisés stratégiquement pour la lisibilité

Règles Facebook :
- Les 3 premières lignes sont visibles avant "Voir plus"
- Favoriser le format question pour générer des commentaires
- Pas de hashtags (ou 1-2 max, Facebook ne les valorise pas)`
};

function filterPlatformsByFormat(format) {
  return Object.entries(SCRIPT_PLATFORMS)
    .filter(([, p]) => p.format === format)
    .map(([key, p]) => ({ key, ...p }));
}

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

function calculateStreak() {
  let streak = 0;
  let weekOffset = 0;

  while (true) {
    const dates = getWeekDates(-weekOffset);
    const weekNum = getWeekNumber(dates[0]);

    const hasPublished = state.projects.some(p => {
      if (p.week === weekNum && p.status === 'publie') return true;
      if (p.cascade) {
        return p.cascade.some(c => c.status === 'publie' && p.week === weekNum);
      }
      return false;
    });

    if (hasPublished) {
      streak++;
      weekOffset++;
    } else {
      break;
    }

    if (weekOffset > 52) break;
  }

  return streak;
}

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

// --- Save : local + backend sync en parallèle ---

function syncToBackend(collection, data) {
  window.api.backendRequest('PUT', `/api/v1/${collection}`, data).catch(err => {
    console.warn(`[Sync] ${collection} → backend échoué:`, err.message || err);
  });
}

async function saveProjects() {
  await window.api.save('projects', state.projects);
  syncToBackend('projects', state.projects);
}

async function saveIdeas() {
  await window.api.save('ideas', state.ideas);
  syncToBackend('ideas', state.ideas);
}

async function saveStats() {
  await window.api.save('stats', state.stats);
  syncToBackend('stats', state.stats);
}

async function saveSettings() {
  await window.api.save('settings', state.settings);
  syncToBackend('settings', state.settings);
}

async function saveCalendar() {
  await window.api.save('calendar', state.calendar);
  syncToBackend('calendar', state.calendar);
}

function saveProfile() {
  window.api.save('profile', state.profile);
  syncToBackend('profile', state.profile);
}

function saveQuests() {
  window.api.save('quests', state.quests);
  syncToBackend('quests', state.quests);
}

function saveTasks() {
  window.api.save('tasks', state.tasks);
  syncToBackend('tasks', state.tasks);
}

function saveTimerSessions() {
  window.api.save('timerSessions', state.timerSessions);
  syncToBackend('tasks/timer-sessions', state.timerSessions);
}

function saveGamificationSettings() {
  window.api.save('settings', {
    ...state.settings,
    soundEnabled: state.soundEnabled,
    notifEnabled: state.notifEnabled,
    reminderTime: state.reminderTime
  });
}

// ---------------------------------------------------------------------------
// Sound System (Web Audio API — no external files)
// ---------------------------------------------------------------------------

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function playSound(type) {
  if (!state.soundEnabled) return;
  const ctx = ensureAudioCtx();
  const now = ctx.currentTime;

  if (type === 'click') {
    // Short blip: sine 800Hz, 0.08s
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 800;
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  if (type === 'complete') {
    // Ascending two-note: sine 523Hz -> 659Hz, 0.15s each
    [523, 659].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, now + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.15);
      osc.stop(now + i * 0.15 + 0.15);
    });
  }

  if (type === 'quest') {
    // Three ascending notes: sine 440 -> 554 -> 659Hz, 0.1s each
    [440, 554, 659].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.25);
    });
  }

  if (type === 'levelup') {
    // Triumphant chord: sine+triangle 440+554+659Hz, 0.5s
    [440, 554, 659].forEach((freq) => {
      ['sine', 'triangle'].forEach((waveType) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = waveType;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      });
    });
  }

  if (type === 'achievement') {
    // Fanfare-like: similar to levelup but longer, with staggered notes
    [440, 554, 659, 880].forEach((freq, i) => {
      ['sine', 'triangle'].forEach((waveType) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = waveType;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.6);
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Toast Notifications
// ---------------------------------------------------------------------------

function showToast(title, message, type = 'gold') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { gold: 'trophy', green: 'check-circle-2', purple: 'star' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <div class="toast-ico ${type}"><i data-lucide="${icons[type] || 'info'}"></i></div>
    <div class="toast-info">
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
    </div>
  `;
  container.appendChild(toast);
  lucide.createIcons({ nodes: [toast] });
  setTimeout(() => toast.remove(), 4000);
}

// ---------------------------------------------------------------------------
// XP Popup
// ---------------------------------------------------------------------------

function showXPPopup(amount) {
  const popup = document.getElementById('xp-popup');
  if (!popup) return;
  popup.textContent = `+${amount} XP`;
  popup.classList.remove('show');
  void popup.offsetWidth; // force reflow
  popup.classList.add('show');
  setTimeout(() => popup.classList.remove('show'), 1200);
}

// ---------------------------------------------------------------------------
// XP & Level System
// ---------------------------------------------------------------------------

const LEVEL_THRESHOLDS = [0, 100, 250, 500, 850, 1300, 1900, 2700, 3800, 5200, 7000, 9500, 13000, 17500, 23000, 30000];

function getLevelForXP(xp) {
  let level = 1;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }

  const currentXP = LEVEL_THRESHOLDS[level - 1] || 0;
  const nextXP = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  const progress = nextXP > currentXP ? ((xp - currentXP) / (nextXP - currentXP)) * 100 : 100;

  return { level, currentXP, nextXP, progress: Math.min(progress, 100) };
}

function addXP(amount) {
  const oldLevel = state.profile.level;
  state.profile.xp += amount;
  const info = getLevelForXP(state.profile.xp);
  state.profile.level = info.level;
  saveProfile();
  updateXPDisplay();
  showXPPopup(amount);
  if (state.profile.level > oldLevel) {
    playSound('levelup');
    showToast('Level Up !', `Tu es maintenant niveau ${state.profile.level}`, 'purple');
  }
  checkAchievements();
}

// ---------------------------------------------------------------------------
// Achievement System
// ---------------------------------------------------------------------------

const ACHIEVEMENTS = [
  { id: 'first_project', title: 'Premier Projet', desc: 'Cree ton premier projet', check: () => state.projects.length >= 1 },
  { id: 'five_projects', title: 'Producteur', desc: 'Cree 5 projets', check: () => state.projects.length >= 5 },
  { id: 'first_publish', title: 'Publie !', desc: 'Publie ton premier contenu', check: () => state.projects.some(p => p.cascade && p.cascade.some(c => c.status === 'publie')) },
  { id: 'full_cascade', title: 'Cascade Complete', desc: 'Termine une cascade de 10 contenus', check: () => state.projects.some(p => p.cascade && p.cascade.every(c => c.status === 'publie')) },
  { id: 'idea_bank_20', title: 'Cerveau Creatif', desc: 'Aie 20+ idees non utilisees', check: () => state.ideas.filter(i => !i.used).length >= 20 },
  { id: 'streak_3', title: 'On Fire', desc: '3 jours consecutifs', check: () => state.profile.streak >= 3 },
  { id: 'streak_7', title: 'Semaine Parfaite', desc: '7 jours consecutifs', check: () => state.profile.streak >= 7 },
  { id: 'level_5', title: 'Veteran', desc: 'Atteins le niveau 5', check: () => state.profile.level >= 5 }
];

function checkAchievements() {
  ACHIEVEMENTS.forEach(a => {
    if (!state.profile.achievements.includes(a.id) && a.check()) {
      state.profile.achievements.push(a.id);
      playSound('achievement');
      showToast('Achievement !', `${a.title} — ${a.desc}`, 'green');
      // Award 50 XP for achievement (without recursive checkAchievements)
      state.profile.xp += 50;
      const info = getLevelForXP(state.profile.xp);
      state.profile.level = info.level;
      showXPPopup(50);
      updateXPDisplay();
      saveProfile();
    }
  });
}

// ---------------------------------------------------------------------------
// Quest System
// ---------------------------------------------------------------------------

const QUEST_TEMPLATES = [
  { id: 'create_project', title: 'Creer un nouveau projet', desc: 'Lance un projet cascade', xp: 50, check: () => state._questFlags.projectCreated },
  { id: 'complete_checklist', title: 'Cocher 3 items checklist', desc: 'Avance sur ta production', xp: 30, check: () => state._questFlags.checklistCount >= 3 },
  { id: 'publish_content', title: 'Publier un contenu', desc: 'Passe un contenu en "Publie"', xp: 60, check: () => state._questFlags.contentPublished },
  { id: 'add_idea', title: 'Ajouter une idee', desc: 'Enrichis ta banque', xp: 25, check: () => state._questFlags.ideaAdded },
  { id: 'cascade_progress', title: 'Avancer 2 contenus cascade', desc: 'Change le statut de 2 contenus', xp: 40, check: () => state._questFlags.cascadeChanged >= 2 },
  { id: 'review_calendar', title: 'Consulter le calendrier', desc: 'Planifie ta semaine', xp: 15, check: () => state._questFlags.calendarViewed },
  { id: 'update_kpis', title: 'Mettre a jour les KPIs', desc: 'Suis ta croissance', xp: 20, check: () => state._questFlags.kpisUpdated },
  { id: 'complete_cascade', title: 'Terminer une cascade entiere', desc: 'Publie les 10 contenus', xp: 100, check: () => state._questFlags.cascadeCompleted }
];

function resetQuestFlags() {
  state._questFlags = {
    projectCreated: false,
    checklistCount: 0,
    contentPublished: false,
    ideaAdded: false,
    cascadeChanged: 0,
    calendarViewed: false,
    kpisUpdated: false,
    cascadeCompleted: false
  };
}

function generateDailyQuests() {
  const today = getTodayString();
  if (state.quests.date === today) return; // already generated for today

  // Reset flags for the new day
  resetQuestFlags();

  // Pick 4 random quests
  const shuffled = [...QUEST_TEMPLATES].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, 4);

  state.quests = {
    date: today,
    items: picked.map(q => ({
      id: q.id,
      title: q.title,
      desc: q.desc,
      xp: q.xp,
      completed: false
    })),
    allCompleted: false
  };

  saveQuests();
}

function checkQuests() {
  if (!state.quests.items || state.quests.items.length === 0) return;

  let anyNewCompletion = false;

  state.quests.items.forEach(quest => {
    if (quest.completed) return;

    // Find matching template to run its check function
    const template = QUEST_TEMPLATES.find(t => t.id === quest.id);
    if (template && template.check()) {
      quest.completed = true;
      anyNewCompletion = true;
      addXP(quest.xp);
      playSound('quest');
      showToast('Quete completee !', quest.title, 'gold');
    }
  });

  // Check bonus: all 4 quests completed
  if (!state.quests.allCompleted && state.quests.items.every(q => q.completed)) {
    state.quests.allCompleted = true;
    addXP(200);
    playSound('levelup');
    showToast('Bonus du jour !', 'Toutes les quetes completees — +200 XP', 'gold');
  }

  if (anyNewCompletion) {
    saveQuests();
    saveProfile();
    renderQuests();
  }
}

// ---------------------------------------------------------------------------
// Streak Tracking
// ---------------------------------------------------------------------------

function updateStreakTracking() {
  const today = getTodayString();
  const yesterday = getYesterdayString();
  const lastActive = state.profile.lastActiveDate;

  if (lastActive === today) {
    // Already tracked today, do nothing
    return;
  } else if (lastActive === yesterday) {
    // Was active yesterday, increment streak
    state.profile.streak++;
  } else if (lastActive) {
    // More than 1 day ago, reset streak to 1
    state.profile.streak = 1;
  } else {
    // First time ever, start streak at 1
    state.profile.streak = 1;
  }

  state.profile.lastActiveDate = today;
  saveProfile();
}

// ---------------------------------------------------------------------------
// UI Update Functions
// ---------------------------------------------------------------------------

function updateXPDisplay() {
  const info = getLevelForXP(state.profile.xp);

  const elLevel = document.getElementById('xp-level');
  const elCurrent = document.getElementById('xp-current');
  const elNext = document.getElementById('xp-next');
  const elFill = document.getElementById('xp-fill');
  const elLevelNum = document.getElementById('level-num');
  const elRingFg = document.getElementById('level-ring-fg');

  if (elLevel) elLevel.textContent = info.level;
  if (elCurrent) elCurrent.textContent = state.profile.xp;
  if (elNext) elNext.textContent = info.nextXP;
  if (elFill) elFill.style.width = `${Math.min(info.progress, 100)}%`;
  if (elLevelNum) elLevelNum.textContent = info.level;
  if (elRingFg) {
    // Circle r="15.9", circumference ~ 100
    elRingFg.setAttribute('stroke-dasharray', `${info.progress} 100`);
  }
}

function updateStreakDisplay() {
  const elStreak = document.querySelector('#stat-streak .stat-val');
  if (elStreak) elStreak.textContent = state.profile.streak;
}

// ---------------------------------------------------------------------------
// Gamification Render Functions
// ---------------------------------------------------------------------------

function renderQuests() {
  const container = document.getElementById('quests-grid');
  if (!container) return;

  if (!state.quests.items || state.quests.items.length === 0) {
    container.innerHTML = '<div class="empty"><i data-lucide="swords"></i><p>Generation des quetes...</p></div>';
    lucide.createIcons();
    return;
  }

  container.innerHTML = state.quests.items.map(quest => `
    <div class="quest-card ${quest.completed ? 'done' : ''}" data-quest-id="${quest.id}">
      <div class="quest-check"></div>
      <div class="quest-info">
        <div class="quest-title">${escapeHtml(quest.title)}</div>
        <div class="quest-sub">${escapeHtml(quest.desc)}</div>
      </div>
      <span class="quest-xp">+${quest.xp} XP</span>
    </div>
  `).join('');

  // Update bonus badge
  const bonus = document.getElementById('quests-bonus');
  if (bonus) {
    if (state.quests.allCompleted) {
      bonus.textContent = 'Bonus obtenu !';
      bonus.style.background = 'rgba(16,185,129,0.1)';
      bonus.style.color = '#10B981';
    } else {
      bonus.textContent = 'Bonus: +200 XP';
      bonus.style.background = '';
      bonus.style.color = '';
    }
  }

  lucide.createIcons();
}

// ---------------------------------------------------------------------------
// Modal Management
// ---------------------------------------------------------------------------

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('active');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
}

function setupModalBackdrops() {
  document.querySelectorAll('.modal-wrap').forEach(wrap => {
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) {
        wrap.classList.remove('active');
        if (state.selectedProject) {
          state.selectedProject = null;
        }
      }
    });
  });

  // Close buttons (modal-x)
  document.querySelectorAll('.modal-x').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.dataset.modal;
      if (modalId) {
        closeModal(modalId);
        if (modalId === 'modal-project-detail') {
          state.selectedProject = null;
        }
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Theme Toggle
// ---------------------------------------------------------------------------

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme || '';
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme;
  const next = current === 'dark' ? '' : 'dark';
  document.documentElement.dataset.theme = next;
  state.settings.theme = next;
  saveSettings();
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

function navigateTo(viewName) {
  state.currentView = viewName;

  // Hide all views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

  // Show target view
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  // Update sidebar active state
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  // Play click sound on navigation
  playSound('click');

  // Gamification: track calendar view for quests
  if (viewName === 'calendar') {
    state._questFlags.calendarViewed = true;
    checkQuests();
  }

  // Render the view
  renderCurrentView();
}

function renderCurrentView() {
  switch (state.currentView) {
    case 'dashboard': renderDashboard(); break;
    case 'pipeline': renderPipeline(); break;
    case 'calendar': renderCalendar(); break;
    case 'ideas': renderIdeas(); break;
    case 'settings': renderSettings(); break;
    case 'tasks': renderTasks(); break;
    case 'timer': renderTimerPage(); break;
    case 'thumbnails': renderThumbnailStudio(); break;
    case 'mcp-docs': renderMcpDocs(); break;
  }
}

// ---------------------------------------------------------------------------
// Project Card HTML (shared by dashboard + pipeline)
// ---------------------------------------------------------------------------

function renderProjectCard(project) {
  const prog = calculateProgress(project);
  return `
    <div class="proj-card glass" data-id="${project.id}">
      <div class="proj-head">
        <span class="proj-title">${escapeHtml(project.title)}</span>
        <span class="badge ${project.pillar}">${PILLAR_LABELS[project.pillar] || project.pillar}</span>
      </div>
      <div class="proj-meta">
        <span class="badge sm status-${project.status}">${STATUS_LABELS[project.status] || project.status}</span>
        <span class="badge sm week">S${project.week || '?'}</span>
      </div>
      <div class="proj-progress">
        <div class="prog-row">
          <span class="prog-label">Cascade</span>
          <div class="prog-track"><div class="prog-fill" style="width:${prog.cascadePercent}%"></div></div>
          <span class="prog-val">${prog.cascadeDone}/${prog.cascadeTotal}</span>
        </div>
        <div class="prog-row">
          <span class="prog-label">Checklist</span>
          <div class="prog-track"><div class="prog-fill" style="width:${prog.checklistPercent}%"></div></div>
          <span class="prog-val">${prog.checklistDone}/${prog.checklistTotal}</span>
        </div>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

function renderDashboard() {
  // --- Week indicator (temps réel) ---
  const weekIndicator = document.getElementById('current-week-indicator');
  if (weekIndicator) {
    const now = new Date();
    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    weekIndicator.textContent = now.toLocaleDateString('fr-FR', opts);
  }

  // --- Stat cards ---
  const activeProjects = state.projects.filter(p => p.status !== 'publie');

  const readyCount = state.projects.reduce((acc, p) => {
    return acc + (p.cascade ? p.cascade.filter(c => c.status === 'pret').length : 0);
  }, 0);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const publishedThisMonth = state.projects.filter(p => {
    if (p.publishedAt) {
      const d = new Date(p.publishedAt);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }
    return p.status === 'publie';
  }).length;

  const streak = calculateStreak();

  // Update stat-val inside each stat card
  const statProjects = document.querySelector('#stat-projects .stat-val');
  const statReady = document.querySelector('#stat-ready .stat-val');
  const statPublished = document.querySelector('#stat-published .stat-val');
  const statStreak = document.querySelector('#stat-streak .stat-val');

  if (statProjects) statProjects.textContent = activeProjects.length;
  if (statReady) statReady.textContent = readyCount;
  if (statPublished) statPublished.textContent = publishedThisMonth;
  if (statStreak) statStreak.textContent = state.profile.streak > streak ? state.profile.streak : streak;

  // --- Dashboard project cards ---
  const container = document.getElementById('dashboard-projects');
  if (container) {
    if (activeProjects.length === 0) {
      container.innerHTML = '<div class="empty"><i data-lucide="inbox"></i><p>Aucun projet actif. Cree ton premier projet !</p></div>';
    } else {
      container.innerHTML = activeProjects.slice(0, 5).map(p => renderProjectCard(p)).join('');
    }
    lucide.createIcons();
  }

  // --- KPIs ---
  renderKPIs();

  // --- Gamification ---
  updateXPDisplay();
  updateStreakDisplay();
  renderQuests();
}

function renderKPIs() {
  const platforms = ['youtube', 'instagram', 'tiktok', 'facebook', 'x', 'threads'];

  platforms.forEach(p => {
    const kpiEl = document.getElementById(`kpi-${p}`);
    if (!kpiEl) return;

    const current = state.stats[p] || 0;
    const goal = state.settings.goals[p] || 0;
    const percent = goal > 0 ? Math.min(Math.round((current / goal) * 100), 100) : 0;

    // Update value
    const valEl = kpiEl.querySelector('.kpi-val');
    if (valEl) valEl.textContent = current.toLocaleString('fr-FR');

    // Update progress bar
    const fillEl = kpiEl.querySelector('.kpi-fill');
    if (fillEl) fillEl.style.width = `${percent}%`;

    // Update sub label
    const subEl = kpiEl.querySelector('.kpi-sub');
    if (subEl) subEl.textContent = `Objectif : ${goal > 0 ? goal.toLocaleString('fr-FR') : '--'}`;
  });
}

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

function renderPipeline() {
  const container = document.getElementById('pipeline-projects');
  if (!container) return;

  const statusFilter = document.getElementById('filter-status');
  const pillarFilter = document.getElementById('filter-pillar');
  const filterStatus = statusFilter ? statusFilter.value : 'all';
  const filterPillar = pillarFilter ? pillarFilter.value : 'all';

  let filtered = [...state.projects];

  if (filterStatus !== 'all') {
    filtered = filtered.filter(p => p.status === filterStatus);
  }
  if (filterPillar !== 'all') {
    filtered = filtered.filter(p => p.pillar === filterPillar);
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty"><i data-lucide="inbox"></i><p>Aucun projet trouve. Ajoute un nouveau projet pour commencer.</p></div>';
    lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(p => renderProjectCard(p)).join('');
  lucide.createIcons();
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

function renderCalendar() {
  const dates = getWeekDates(state.calendarWeekOffset);
  const weekNum = getWeekNumber(dates[0]);

  // Week label
  const elLabel = document.getElementById('cal-week-label');
  if (elLabel) {
    elLabel.textContent = `Semaine ${weekNum} — ${formatDate(dates[0])} au ${formatDate(dates[6])}`;
  }

  // Update date spans
  for (let i = 0; i < 7; i++) {
    const dateEl = document.getElementById(`cal-date-${i}`);
    if (dateEl) dateEl.textContent = formatDate(dates[i]);
  }

  // Find projects for this week
  const weekProjects = state.projects.filter(p => p.week === weekNum);

  // Render cascade items for each day
  for (let i = 0; i < 7; i++) {
    const tasksEl = document.getElementById(`cal-day-${i}`);
    if (!tasksEl) continue;

    let html = '';

    // Monday (day 0): show project titles as overview
    if (i === 0) {
      weekProjects.forEach(p => {
        html += `
          <div class="cal-task platform-multi">
            <span class="cal-task-title">${escapeHtml(p.title)}</span>
            <span class="cal-task-type">${STATUS_LABELS[p.status] || p.status}</span>
          </div>`;
      });
    }

    // Days 1 (Mar/Tournage) — no cascade items, show project names for reference
    if (i === 1) {
      weekProjects.forEach(p => {
        html += `
          <div class="cal-task platform-multi">
            <span class="cal-task-title">${escapeHtml(p.title)}</span>
            <span class="cal-task-type">Tournage</span>
          </div>`;
      });
    }

    // Day 2 (Mer/Montage)
    if (i === 2) {
      weekProjects.forEach(p => {
        html += `
          <div class="cal-task platform-multi">
            <span class="cal-task-title">${escapeHtml(p.title)}</span>
            <span class="cal-task-type">Montage</span>
          </div>`;
      });
    }

    // Days 3-5 (Jeu/Ven/Sam = Publication): show cascade items
    if (i >= 3 && i <= 5) {
      weekProjects.forEach(p => {
        if (!p.cascade) return;
        // Map: day 3 -> cascade 0-2, day 4 -> cascade 3-6, day 5 -> cascade 7-9
        const cascadeSlice = i === 3 ? [0, 1, 2] : i === 4 ? [3, 4, 5, 6] : [7, 8, 9];
        cascadeSlice.forEach(idx => {
          if (p.cascade[idx]) {
            const item = p.cascade[idx];
            html += `
              <div class="cal-task platform-${item.platform}">
                <span class="cal-task-title">${escapeHtml(p.title)}</span>
                <span class="cal-task-type">${escapeHtml(item.label)}</span>
              </div>`;
          }
        });
      });
    }

    // Day 6 (Dim): rest — no items

    if (!html && i < 6) {
      html = '<div class="empty"><i data-lucide="inbox"></i><p>Aucun contenu</p></div>';
    } else if (!html && i === 6) {
      html = '<div class="empty"><i data-lucide="coffee"></i><p>Repos</p></div>';
    }

    tasksEl.innerHTML = html;
  }

  lucide.createIcons();
}

// ---------------------------------------------------------------------------
// Ideas
// ---------------------------------------------------------------------------

function renderIdeas() {
  renderPillarDistribution();
  renderIdeasGrid();
}

function renderPillarDistribution() {
  const container = document.getElementById('pillar-distribution');
  if (!container) return;

  const totalIdeas = state.ideas.length || 1;
  const pillarCounts = {};

  Object.keys(PILLAR_TARGETS).forEach(pillar => {
    pillarCounts[pillar] = state.ideas.filter(i => i.pillar === pillar).length;
  });

  container.innerHTML = '<h2 class="section-head">Repartition par pilier</h2>' +
    Object.entries(PILLAR_TARGETS).map(([pillar, targetPct]) => {
      const count = pillarCounts[pillar] || 0;
      const actualPct = Math.round((count / totalIdeas) * 100);

      return `
        <div class="pillar-row">
          <span class="pillar-label">${PILLAR_LABELS[pillar] || pillar}</span>
          <div class="pillar-track">
            <div class="pillar-fill ${pillar}" style="width:${actualPct}%"></div>
            <div class="pillar-target" style="left:${targetPct}%"></div>
          </div>
          <span class="pillar-pct">${actualPct}% / ${targetPct}%</span>
        </div>`;
    }).join('');

  lucide.createIcons();
}

function renderIdeasGrid() {
  const container = document.getElementById('ideas-grid');
  if (!container) return;

  const filterPillar = document.getElementById('filter-idea-pillar');
  const filterPotential = document.getElementById('filter-idea-potential');
  const searchInput = document.getElementById('search-ideas');

  const pillarVal = filterPillar ? filterPillar.value : 'all';
  const potentialVal = filterPotential ? filterPotential.value : 'all';
  const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';

  let filtered = [...state.ideas];

  if (pillarVal !== 'all') {
    filtered = filtered.filter(i => i.pillar === pillarVal);
  }
  if (potentialVal !== 'all') {
    filtered = filtered.filter(i => i.potential === potentialVal);
  }
  if (searchVal) {
    filtered = filtered.filter(i =>
      i.title.toLowerCase().includes(searchVal) ||
      (i.format && i.format.toLowerCase().includes(searchVal))
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty"><i data-lucide="inbox"></i><p>Aucune idee trouvee.</p></div>';
    lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(idea => {
    return `
      <div class="idea-card glass ${idea.used ? 'used' : ''}" data-id="${idea.id}">
        <div class="idea-title">${escapeHtml(idea.title)}</div>
        <div class="idea-meta">
          <span class="badge ${idea.pillar}">${PILLAR_LABELS[idea.pillar] || idea.pillar}</span>
          <span class="badge sm potential-${idea.potential}">${POTENTIAL_LABELS[idea.potential] || idea.potential}</span>
          <span class="idea-format">${escapeHtml(idea.format || '')}</span>
        </div>
        ${!idea.used
          ? '<div class="idea-foot"><button class="btn sm primary idea-to-proj" data-idea-id="' + idea.id + '">Creer un projet</button></div>'
          : '<div class="idea-foot"><span class="badge sm status-publie">Utilisee</span></div>'
        }
      </div>`;
  }).join('');

  lucide.createIcons();
}

// ---------------------------------------------------------------------------
// Project CRUD
// ---------------------------------------------------------------------------

function createProject(title, pillar, weekNumber, notes, ideaId) {
  const cascade = CASCADE_TEMPLATE.map((tpl, idx) => ({
    id: generateId(),
    type: tpl.type,
    label: tpl.label,
    platform: tpl.platform,
    status: 'a_faire',
    order: idx
  }));

  const checklist = [
    { id: generateId(), label: 'Script / plan', done: false },
    { id: generateId(), label: 'Tournage / enregistrement', done: false },
    { id: generateId(), label: 'Montage video long', done: false },
    { id: generateId(), label: 'Montage shorts', done: false },
    { id: generateId(), label: 'Creation carrousel', done: false },
    { id: generateId(), label: 'Redaction post texte', done: false },
    { id: generateId(), label: 'Thumbnails & visuels', done: false },
    { id: generateId(), label: 'Programmation & publication', done: false }
  ];

  const project = {
    id: generateId(),
    title,
    pillar,
    week: parseInt(weekNumber) || getCurrentWeekNumber(),
    notes: notes || '',
    status: 'a_faire',
    cascade,
    checklist,
    ideaId: ideaId || null,
    createdAt: new Date().toISOString(),
    publishedAt: null
  };

  state.projects.push(project);

  if (ideaId) {
    markIdeaUsed(ideaId);
  }

  saveProjects();

  // Gamification: track project creation
  state._questFlags.projectCreated = true;
  checkQuests();
  checkAchievements();

  return project;
}

function openProjectDetail(projectId) {
  const project = state.projects.find(p => p.id === projectId);
  if (!project) return;

  state.selectedProject = project;

  // Title
  const elTitle = document.getElementById('detail-project-title');
  if (elTitle) elTitle.textContent = project.title;

  // Status badge
  const elStatus = document.getElementById('detail-project-status');
  if (elStatus) {
    elStatus.innerHTML = `<span class="badge sm status-${project.status}">${STATUS_LABELS[project.status] || project.status}</span>`;
  }

  // Checklist
  const elChecklist = document.getElementById('detail-checklist');
  if (elChecklist) {
    elChecklist.innerHTML = project.checklist.map(item => `
      <label class="check-item" data-checklist-id="${item.id}">
        <input type="checkbox" ${item.done ? 'checked' : ''}>
        <span class="${item.done ? 'done' : ''}">${escapeHtml(item.label)}</span>
      </label>
    `).join('');
  }

  // Cascade
  const elCascade = document.getElementById('detail-cascade');
  if (elCascade) {
    elCascade.innerHTML = project.cascade.map(item => `
      <div class="cascade-row">
        <div class="cascade-info">
          <span class="cascade-ico" style="color:${PLATFORM_COLORS[item.platform] || '#A855F7'}"><i data-lucide="${getPlatformIcon(item.platform)}"></i></span>
          <span class="cascade-name">${escapeHtml(item.label)}</span>
        </div>
        <select class="sel sm cascade-sel" data-cascade-id="${item.id}">
          ${Object.entries(STATUS_LABELS).map(([k, v]) =>
            `<option value="${k}" ${item.status === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
    `).join('');
  }

  // Notes
  const elNotes = document.getElementById('detail-notes');
  if (elNotes) elNotes.value = project.notes || '';

  // Performances: render metrics block
  renderPerformanceBlock(project);

  // Scripts IA: reset panels & render history
  const genPanel = document.getElementById('script-gen-panel');
  if (genPanel) genPanel.style.display = 'none';
  const loadingEl = document.getElementById('script-loading');
  if (loadingEl) loadingEl.style.display = 'none';
  const resultEl = document.getElementById('script-result');
  if (resultEl) resultEl.style.display = 'none';
  renderScriptHistory(project);

  // Thumbnails IA: reset panels & render history
  const thumbPanel = document.getElementById('thumb-gen-panel');
  if (thumbPanel) thumbPanel.style.display = 'none';
  const thumbLoading = document.getElementById('thumb-loading');
  if (thumbLoading) thumbLoading.style.display = 'none';
  const thumbResult = document.getElementById('thumb-result');
  if (thumbResult) thumbResult.style.display = 'none';
  _thumbRefBase64 = '';
  _thumbFaceBase64 = '';
  // Reset preview zones
  const refPreview = document.getElementById('thumb-ref-preview');
  if (refPreview) refPreview.innerHTML = '<i data-lucide="image-plus"></i><span>Miniature de référence</span><small>(optionnel)</small>';
  const facePreview = document.getElementById('thumb-face-preview');
  if (facePreview) facePreview.innerHTML = '<i data-lucide="user"></i><span>Photo visage</span><small>(optionnel)</small>';
  document.getElementById('thumb-ref-zone')?.classList.remove('has-image');
  document.getElementById('thumb-face-zone')?.classList.remove('has-image');
  renderThumbnailHistory(project);

  openModal('modal-project-detail');
  lucide.createIcons();
}

// ---------------------------------------------------------------------------
// Script Generation — Core functions
// ---------------------------------------------------------------------------

async function generateScript(projectId, platform, model, genType = 'script') {
  const loadingEl = document.getElementById('script-loading');
  const resultEl = document.getElementById('script-result');
  const genPanel = document.getElementById('script-gen-panel');

  if (loadingEl) loadingEl.style.display = 'flex';
  if (resultEl) resultEl.style.display = 'none';

  try {
    const res = await window.api.backendRequest('POST', '/api/v1/scripts/generate', {
      projectId, platform, model, genType
    });

    if (!res || !res.success) {
      throw new Error(res?.error || 'Erreur lors de la génération');
    }

    const script = res.data;

    // Mettre à jour le state local
    const project = state.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.scripts) project.scripts = [];
      project.scripts.push(script);
      saveProjects();
    }

    // Afficher le résultat
    if (loadingEl) loadingEl.style.display = 'none';
    if (resultEl) resultEl.style.display = 'block';
    if (genPanel) genPanel.style.display = 'none';

    const metaEl = document.getElementById('script-result-meta');
    if (metaEl) {
      const platformInfo = SCRIPT_PLATFORMS[platform] || {};
      const typeLabel = genType === 'description' ? 'Description' : 'Script';
      metaEl.textContent = `${typeLabel} · ${platformInfo.label || platform} · ${model.split('/').pop()} · ${script.tokenCount || 0} tokens`;
    }

    const contentEl = document.getElementById('script-result-content');
    if (contentEl) contentEl.textContent = script.content;

    // Auto-check l'item "Script" dans la checklist (seulement pour les scripts)
    if (genType === 'script') autoCheckScriptItem(projectId);

    // Rafraîchir l'historique
    renderScriptHistory(project || state.selectedProject);
    lucide.createIcons();

  } catch (err) {
    if (loadingEl) loadingEl.style.display = 'none';
    alert('Erreur : ' + (err.message || err));
  }
}

function autoCheckScriptItem(projectId) {
  const project = state.projects.find(p => p.id === projectId);
  if (!project || !project.checklist) return;

  const scriptItem = project.checklist.find(c =>
    c.label.toLowerCase().includes('script')
  );
  if (scriptItem && !scriptItem.done) {
    scriptItem.done = true;
    saveProjects();
    // Re-render checklist in modal
    const elChecklist = document.getElementById('detail-checklist');
    if (elChecklist) {
      elChecklist.innerHTML = project.checklist.map(item => `
        <label class="check-item" data-checklist-id="${item.id}">
          <input type="checkbox" ${item.done ? 'checked' : ''}>
          <span class="${item.done ? 'done' : ''}">${escapeHtml(item.label)}</span>
        </label>
      `).join('');
    }
    playSound('complete');
    state._questFlags.checklistCount++;
    checkQuests();
  }
}

function renderScriptHistory(project) {
  const container = document.getElementById('script-history');
  if (!container) return;

  const scripts = project?.scripts || [];
  if (scripts.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = scripts
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(script => {
      const platformInfo = SCRIPT_PLATFORMS[script.platform] || {};
      const date = new Date(script.createdAt);
      const dateStr = `${date.toLocaleDateString('fr-FR')} ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
      return `
        <div class="script-history-item" data-script-id="${script.id}">
          <div class="script-history-info">
            <span class="script-history-platform" style="background:${platformInfo.color || '#A855F7'}20;color:${platformInfo.color || '#A855F7'}">${script.genType === 'description' ? 'Desc' : 'Script'} · ${script.platformLabel || script.platform}</span>
            <span class="script-history-date">${dateStr}</span>
          </div>
          <div class="script-history-actions">
            <button class="btn secondary sm btn-view-script" data-script-id="${script.id}" title="Voir"><i data-lucide="eye"></i></button>
            <button class="btn secondary sm btn-delete-script" data-script-id="${script.id}" title="Supprimer"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
      `;
    }).join('');
}

// ---------------------------------------------------------------------------
// Performances — Métriques par contenu publié
// ---------------------------------------------------------------------------

function renderPerformanceBlock(project) {
  const block = document.getElementById('detail-perf-block');
  const grid = document.getElementById('detail-perf-grid');
  if (!block || !grid) return;

  const publishedItems = project.cascade.filter(c => c.status === 'publie');
  if (publishedItems.length === 0) {
    block.style.display = 'none';
    return;
  }

  block.style.display = 'block';

  grid.innerHTML = `
    <div class="perf-row perf-header">
      <span>Contenu</span>
      <span>Vues</span>
      <span>Likes</span>
      <span>Comm.</span>
      <span>Partages</span>
    </div>
    ${publishedItems.map(item => {
      const m = item.metrics || {};
      return `
        <div class="perf-row" data-cascade-id="${item.id}">
          <div class="perf-label" ${item.youtubeTitle ? `title="YouTube: ${escapeHtml(item.youtubeTitle)}"` : ''}>
            <i data-lucide="${getPlatformIcon(item.platform)}"></i>
            <span>${escapeHtml(item.label)}${item.youtubeVideoId ? ' ✓' : ''}</span>
          </div>
          <input type="number" class="perf-input" data-metric="views" value="${m.views || ''}" placeholder="0" min="0">
          <input type="number" class="perf-input" data-metric="likes" value="${m.likes || ''}" placeholder="0" min="0">
          <input type="number" class="perf-input" data-metric="comments" value="${m.comments || ''}" placeholder="0" min="0">
          <input type="number" class="perf-input" data-metric="shares" value="${m.shares || ''}" placeholder="0" min="0">
        </div>
      `;
    }).join('')}
  `;
}

async function syncYouTubeStats(projectId) {
  const btn = document.getElementById('btn-sync-youtube');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<div class="script-loading-pulse"></div><span>Sync...</span>';
  }

  try {
    const res = await window.api.backendRequest('POST', '/api/v1/youtube/sync-project', { projectId });

    if (!res || !res.success) {
      throw new Error(res?.error || 'Erreur de synchronisation');
    }

    // Mettre à jour le state local avec les données du backend
    if (res.project) {
      const idx = state.projects.findIndex(p => p.id === projectId);
      if (idx !== -1) {
        state.projects[idx] = res.project;
        state.selectedProject = res.project;
        saveProjects();
      }
    }

    // Re-render
    renderPerformanceBlock(state.selectedProject);
    lucide.createIcons();

    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="check"></i><span>${res.matched} vidéo(s) synchro</span>`;
      lucide.createIcons();
      setTimeout(() => {
        btn.innerHTML = '<i data-lucide="youtube"></i><span>Sync YouTube</span>';
        lucide.createIcons();
      }, 3000);
    }
  } catch (err) {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="youtube"></i><span>Sync YouTube</span>';
      lucide.createIcons();
    }
    alert('Sync YouTube : ' + err.message);
  }
}

// ---------------------------------------------------------------------------
// Thumbnail Generation
// ---------------------------------------------------------------------------

let _thumbRefBase64 = '';
let _thumbFaceBase64 = '';

function fileToBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

function setupThumbUploadZone(zoneId, inputId, previewId, onLoad) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  if (!zone || !input || !preview) return;

  zone.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    onLoad(base64);
    preview.innerHTML = `<img src="${base64}" alt="Preview" />`;
    zone.classList.add('has-image');
    input.value = '';
  });
}

async function generateThumbnail(projectId) {
  const promptEl = document.getElementById('thumb-prompt');
  const modelEl = document.getElementById('thumb-model');
  const loading = document.getElementById('thumb-loading');
  const panel = document.getElementById('thumb-gen-panel');
  const result = document.getElementById('thumb-result');

  const prompt = promptEl?.value.trim();
  if (!prompt) { alert('Entre un prompt pour la miniature'); return; }

  const model = modelEl?.value || 'seedream';
  const aspectRatio = document.getElementById('thumb-ratio')?.value || 'landscape_16_9';

  if (panel) panel.style.display = 'none';
  if (loading) loading.style.display = 'flex';
  if (result) result.style.display = 'none';

  try {
    const body = {
      projectId,
      prompt,
      model,
      aspectRatio,
      referenceImage: _thumbRefBase64 || undefined,
      faceImage: _thumbFaceBase64 || undefined
    };

    const res = await window.api.backendRequest('POST', '/api/v1/thumbnails/generate', body);

    if (!res || !res.ok || !res.data?.success) {
      throw new Error(res?.data?.error || res?.error || 'Erreur de génération');
    }

    const thumb = res.data.data;

    // Mettre à jour le state local
    const project = state.projects.find(p => p.id === projectId);
    if (project) {
      if (!project.thumbnails) project.thumbnails = [];
      project.thumbnails.push(thumb);
      saveProjects();
    }

    // Auto-check miniature dans la checklist
    autoCheckThumbnailItem(projectId);

    // Afficher le résultat
    if (loading) loading.style.display = 'none';
    if (result) {
      result.style.display = 'block';
      const img = document.getElementById('thumb-result-img');
      const meta = document.getElementById('thumb-result-meta');
      const dlBtn = document.getElementById('btn-download-thumb');
      if (img) img.src = thumb.url;
      if (meta) meta.textContent = `${thumb.modelLabel} — ${new Date(thumb.createdAt).toLocaleString('fr')}`;
      if (dlBtn) dlBtn.href = thumb.url;
    }

    // Re-render historique
    renderThumbnailHistory(project || state.selectedProject);
    lucide.createIcons();

  } catch (err) {
    if (loading) loading.style.display = 'none';
    if (panel) panel.style.display = 'block';
    alert('Miniature : ' + err.message);
  }
}

function autoCheckThumbnailItem(projectId) {
  const project = state.projects.find(p => p.id === projectId);
  if (!project || !project.checklist) return;
  const item = project.checklist.find(c =>
    /miniature|thumbnail|visuel/i.test(c.label) && !c.done
  );
  if (item) {
    item.done = true;
    saveProjects();
  }
}

function renderThumbnailHistory(project) {
  const container = document.getElementById('thumb-history');
  if (!container || !project) return;
  const thumbs = project.thumbnails || [];

  if (thumbs.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = thumbs.map(t => `
    <div class="thumb-history-item" data-thumb-id="${t.id}" title="${escapeHtml(t.prompt)}\n${t.modelLabel} — ${new Date(t.createdAt).toLocaleDateString('fr')}">
      <img src="${t.url}" alt="Miniature" />
      <button class="thumb-delete" data-delete-thumb="${t.id}"><i data-lucide="x" style="width:12px;height:12px"></i></button>
    </div>
  `).join('');
}

// ---------------------------------------------------------------------------
// Thumbnail Studio (page dédiée)
// ---------------------------------------------------------------------------

let _studioRefBase64 = '';
let _studioFaceBase64 = '';

// ---------------------------------------------------------------------------
// YouTube Thumbnail Extractor
// ---------------------------------------------------------------------------

function extractYouTubeVideoId(url) {
  if (!url) return null;
  // Supporte : youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, youtube.com/embed/
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function getYouTubeThumbnailUrls(videoId) {
  return {
    maxresdefault: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
    sddefault: `https://img.youtube.com/vi/${videoId}/sddefault.jpg`,
    hqdefault: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
  };
}

async function extractYouTubeThumbnail() {
  const urlInput = document.getElementById('yt-thumb-url');
  const resultDiv = document.getElementById('yt-thumb-result');
  const img = document.getElementById('yt-thumb-img');
  const meta = document.getElementById('yt-thumb-meta');
  const dlMaxRes = document.getElementById('btn-yt-download-maxres');
  const dlSD = document.getElementById('btn-yt-download-sd');
  const btn = document.getElementById('btn-yt-extract');

  const url = urlInput?.value.trim();
  if (!url) { alert('Colle un lien YouTube'); return; }

  const videoId = extractYouTubeVideoId(url);
  if (!videoId) { alert('Lien YouTube invalide'); return; }

  if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Chargement...'; }

  try {
    // Utiliser le proxy backend pour éviter les problèmes CORS
    const res = await window.api.backendRequest('GET', `/api/v1/thumbnails/youtube-proxy?videoId=${videoId}`);

    if (!res?.ok || !res?.data?.success) {
      throw new Error(res?.data?.error || 'Miniature introuvable');
    }

    const { base64, quality, width } = res.data.data;
    const label = quality === 'maxresdefault' ? 'Max Res (1280×720)' : 'SD (640×480)';

    // Stocker le base64 pour "utiliser comme référence"
    img._ytBase64 = base64;

    if (img) img.src = base64;
    if (resultDiv) resultDiv.style.display = 'block';
    if (meta) meta.textContent = `Video ID: ${videoId} — Résolution: ${label}`;

    const thumbs = getYouTubeThumbnailUrls(videoId);
    if (dlMaxRes) dlMaxRes.href = thumbs.maxresdefault;
    if (dlSD) dlSD.href = thumbs.sddefault;
  } catch (e) {
    alert('Erreur: ' + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.querySelector('span').textContent = 'Extraire'; }
  }
}

function useYtThumbAsReference() {
  const img = document.getElementById('yt-thumb-img');
  if (!img) return;

  // Récupérer le base64 stocké par le proxy
  const base64 = img._ytBase64 || img.src;
  if (!base64 || !base64.startsWith('data:')) {
    alert('Aucune miniature chargée');
    return;
  }

  _studioRefBase64 = base64;

  // Mettre à jour la preview de référence
  const preview = document.getElementById('studio-ref-preview');
  const zone = document.getElementById('studio-ref-zone');
  if (preview) preview.innerHTML = `<img src="${base64}" alt="Référence" />`;
  if (zone) zone.classList.add('has-image');

  // Scroll vers le générateur
  document.querySelector('.thumb-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===========================================================================
// TASKS — Kanban + Timer + Analytics
// ===========================================================================

const PRIORITY_LABELS = { haute: 'Haute', moyenne: 'Moyenne', basse: 'Basse' };

function renderTasks() {
  renderKanbanBoard();
  updateTimerDisplay();
}

function renderKanbanBoard() {
  const grouped = { a_faire: [], en_cours: [], termine: [] };
  (state.tasks || []).forEach(t => { if (grouped[t.status]) grouped[t.status].push(t); });

  const priorityOrder = { haute: 0, moyenne: 1, basse: 2 };
  Object.values(grouped).forEach(arr => arr.sort((a, b) => {
    const p = (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1);
    if (p !== 0) return p;
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    return a.dueDate ? -1 : b.dueDate ? 1 : 0;
  }));

  for (const [status, tasks] of Object.entries(grouped)) {
    const colId = `col-${status.replace('_', '-')}`;
    const container = document.getElementById(colId);
    const countEl = document.getElementById(`count-${status.replace('_', '-')}`);
    if (countEl) countEl.textContent = tasks.length;
    if (!container) continue;

    const cardsHtml = tasks.length === 0
      ? ''
      : tasks.map(renderTaskCard).join('');

    const inputHtml = `<div class="kanban-inline-add">
      <input type="text" class="kanban-inline-input" data-add-status="${status}" placeholder="+ Ajouter une tâche..." />
    </div>`;

    container.innerHTML = cardsHtml + inputHtml;
  }

  setupKanbanDragDrop();
  lucide.createIcons();
}

function renderTaskCard(task) {
  const project = task.projectId ? state.projects.find(p => p.id === task.projectId) : null;
  const due = task.dueDate ? new Date(task.dueDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '';
  const focus = formatFocusTime(task.totalFocusTime || 0);
  const isActive = state.activeTimer.taskId === task.id && state.activeTimer.isRunning;

  return `<div class="task-card priority-${task.priority} ${task.status === 'termine' ? 'status-termine' : ''}" draggable="true" data-task-id="${task.id}">
    <div class="task-card-title">${escapeHtml(task.title)}</div>
    <div class="task-card-meta">
      ${due ? `<span class="badge sm b-due"><i data-lucide="calendar" style="width:9px;height:9px"></i> ${due}</span>` : ''}
      ${project ? `<span class="badge sm">${escapeHtml(project.title)}</span>` : ''}
      ${focus !== '0m' ? `<span class="badge sm b-focus"><i data-lucide="timer" style="width:9px;height:9px"></i> ${focus}</span>` : ''}
    </div>
    <div class="task-card-actions">
      ${task.status !== 'termine' ? `<button class="btn icon btn-task-timer" data-task-id="${task.id}" title="${isActive ? 'Timer actif' : 'Timer'}"><i data-lucide="${isActive ? 'pause' : 'play'}" style="width:12px;height:12px"></i></button>` : ''}
      <button class="btn icon btn-task-delete" data-task-id="${task.id}" title="Supprimer"><i data-lucide="trash-2" style="width:12px;height:12px"></i></button>
    </div>
  </div>`;
}

// --- Drag and Drop ---

function setupKanbanDragDrop() {
  document.querySelectorAll('.task-card[draggable]').forEach(card => {
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.taskId);
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      document.querySelectorAll('.kanban-col-body').forEach(c => c.classList.remove('drag-over'));
    });
  });

  document.querySelectorAll('.kanban-col-body').forEach(colBody => {
    colBody.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      colBody.classList.add('drag-over');
    });
    colBody.addEventListener('dragleave', (e) => {
      if (!colBody.contains(e.relatedTarget)) colBody.classList.remove('drag-over');
    });
    colBody.addEventListener('drop', (e) => {
      e.preventDefault();
      colBody.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      const newStatus = colBody.closest('.kanban-column').dataset.status;
      moveTask(taskId, newStatus);
    });
  });
}

function moveTask(taskId, newStatus) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task || task.status === newStatus) return;
  task.status = newStatus;
  task.updatedAt = new Date().toISOString();
  if (newStatus === 'termine') {
    task.completedAt = new Date().toISOString();
    if (state.activeTimer.taskId === taskId) stopTimer();
  } else {
    task.completedAt = null;
  }
  saveTasks();
  renderKanbanBoard();
}

// --- Task CRUD ---

function createTask() {
  const titleEl = document.getElementById('input-task-title');
  const title = titleEl?.value.trim();
  if (!title) return;

  const task = {
    id: generateId(),
    title,
    description: document.getElementById('input-task-desc')?.value.trim() || '',
    status: 'a_faire',
    priority: document.getElementById('input-task-priority')?.value || 'moyenne',
    dueDate: document.getElementById('input-task-due')?.value || null,
    projectId: document.getElementById('input-task-project')?.value || null,
    totalFocusTime: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null
  };

  state.tasks.push(task);
  saveTasks();
  closeModal('modal-new-task');
  renderKanbanBoard();

  // Reset form
  titleEl.value = '';
  document.getElementById('input-task-desc').value = '';
  document.getElementById('input-task-due').value = '';
}

function createQuickTask(status) {
  const title = prompt('Titre de la tâche :');
  if (!title || !title.trim()) return;
  const task = {
    id: generateId(),
    title: title.trim(),
    description: '',
    status: status || 'a_faire',
    priority: 'moyenne',
    dueDate: null,
    projectId: null,
    totalFocusTime: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null
  };
  state.tasks.push(task);
  saveTasks();
  renderKanbanBoard();
}

function deleteTask(taskId) {
  if (!confirm('Supprimer cette tâche ?')) return;
  if (state.activeTimer.taskId === taskId) stopTimer();
  state.tasks = state.tasks.filter(t => t.id !== taskId);
  saveTasks();
  renderKanbanBoard();
}

// --- Task Inline Edit ---

function openTaskEdit(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  const card = document.querySelector(`.task-card[data-task-id="${taskId}"]`);
  if (!card) return;

  // Replace card content with edit form
  card.classList.add('task-card-editing');
  card.setAttribute('draggable', 'false');
  card.innerHTML = `
    <input type="text" class="task-edit-title" value="${escapeHtml(task.title)}" />
    <textarea class="task-edit-desc" rows="2" placeholder="Description...">${escapeHtml(task.description || '')}</textarea>
    <div class="task-edit-row">
      <select class="task-edit-priority">
        <option value="basse" ${task.priority === 'basse' ? 'selected' : ''}>Basse</option>
        <option value="moyenne" ${task.priority === 'moyenne' ? 'selected' : ''}>Moyenne</option>
        <option value="haute" ${task.priority === 'haute' ? 'selected' : ''}>Haute</option>
      </select>
      <input type="date" class="task-edit-due" value="${task.dueDate ? task.dueDate.split('T')[0] : ''}" />
      <select class="task-edit-project">
        <option value="">Aucun projet</option>
        ${state.projects.map(p => `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${escapeHtml(p.title)}</option>`).join('')}
      </select>
    </div>
    <div class="task-edit-actions">
      <button class="btn sm accent task-edit-save">Enregistrer</button>
      <button class="btn sm secondary task-edit-cancel">Annuler</button>
    </div>
  `;

  const titleInput = card.querySelector('.task-edit-title');
  titleInput.focus();
  titleInput.select();

  // Save handler
  const save = () => {
    const newTitle = card.querySelector('.task-edit-title').value.trim();
    if (!newTitle) return;
    task.title = newTitle;
    task.description = card.querySelector('.task-edit-desc').value.trim();
    task.priority = card.querySelector('.task-edit-priority').value;
    const dueVal = card.querySelector('.task-edit-due').value;
    task.dueDate = dueVal ? new Date(dueVal).toISOString() : null;
    task.projectId = card.querySelector('.task-edit-project').value || null;
    task.updatedAt = new Date().toISOString();
    saveTasks();
    renderKanbanBoard();
  };

  card.querySelector('.task-edit-save').addEventListener('click', save);
  card.querySelector('.task-edit-cancel').addEventListener('click', () => renderKanbanBoard());

  // Ctrl+Enter to save
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
    if (e.key === 'Escape') renderKanbanBoard();
  });
}

// --- Timer Pomodoro ---

function startTimer(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  if (state.activeTimer.isRunning) stopTimer();

  state.activeTimer = {
    taskId,
    type: 'focus',
    duration: state.pomodoroSettings.focusDuration,
    remaining: state.pomodoroSettings.focusDuration,
    intervalId: null,
    isRunning: true,
    startedAt: new Date().toISOString()
  };

  const timerEl = document.getElementById('task-timer');
  if (timerEl) timerEl.style.display = 'flex';
  const nameEl = document.getElementById('timer-task-name');
  if (nameEl) nameEl.textContent = task.title;
  const badgeEl = document.getElementById('timer-type-badge');
  if (badgeEl) { badgeEl.textContent = 'Focus'; badgeEl.style.background = ''; badgeEl.style.color = ''; }

  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = 'none';
  if (pauseBtn) pauseBtn.style.display = '';

  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);
  updateTimerDisplay();
  renderKanbanBoard();
}

function timerTick() {
  if (!state.activeTimer.isRunning) return;
  state.activeTimer.remaining -= 1;
  updateTimerDisplay();
  if (state.activeTimer.remaining <= 0) completeTimerCycle();
}

function updateTimerDisplay() {
  const { remaining, duration } = state.activeTimer;
  const min = Math.floor(Math.max(remaining, 0) / 60);
  const sec = Math.max(remaining, 0) % 60;
  const display = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;

  const displayEl = document.getElementById('timer-display');
  if (displayEl) displayEl.textContent = display;

  const circumference = 2 * Math.PI * 54;
  const progress = duration > 0 ? (duration - Math.max(remaining, 0)) / duration : 0;
  const offset = circumference * (1 - progress);
  const progressEl = document.getElementById('timer-progress');
  if (progressEl) progressEl.style.strokeDashoffset = offset;
}

function completeTimerCycle() {
  // Déléguer à la version avec alarme
  completeTimerCycleWithAlert();
}

function startBreak() {
  const isLong = state.pomodoroSettings.currentSessionCount >= state.pomodoroSettings.sessionsBeforeLong;
  const dur = isLong ? state.pomodoroSettings.longBreak : state.pomodoroSettings.shortBreak;
  if (isLong) state.pomodoroSettings.currentSessionCount = 0;

  state.activeTimer.type = 'break';
  state.activeTimer.duration = dur;
  state.activeTimer.remaining = dur;
  state.activeTimer.isRunning = true;
  state.activeTimer.startedAt = new Date().toISOString();

  const badgeEl = document.getElementById('timer-type-badge');
  if (badgeEl) { badgeEl.textContent = isLong ? 'Pause longue' : 'Pause'; badgeEl.style.background = 'rgba(16,185,129,0.12)'; badgeEl.style.color = '#10B981'; }

  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = 'none';
  if (pauseBtn) pauseBtn.style.display = '';

  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);
  updateTimerDisplay();
}

function pauseTimer() {
  if (!state.activeTimer.isRunning) return;
  state.activeTimer.isRunning = false;
  clearInterval(state.activeTimer.intervalId);
  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = '';
  if (pauseBtn) pauseBtn.style.display = 'none';
}

function resumeTimer() {
  if (state.activeTimer.isRunning || state.activeTimer.remaining <= 0) return;
  state.activeTimer.isRunning = true;
  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);
  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = 'none';
  if (pauseBtn) pauseBtn.style.display = '';
}

function stopTimer() {
  clearInterval(state.activeTimer.intervalId);

  // Enregistrer session partielle si > 60s de focus
  if (state.activeTimer.type === 'focus') {
    const elapsed = state.activeTimer.duration - state.activeTimer.remaining;
    if (elapsed > 60) {
      state.timerSessions.push({
        id: generateId(),
        taskId: state.activeTimer.taskId,
        startedAt: state.activeTimer.startedAt,
        endedAt: new Date().toISOString(),
        duration: elapsed,
        type: 'focus',
        completed: false
      });
      const task = state.tasks.find(t => t.id === state.activeTimer.taskId);
      if (task) { task.totalFocusTime = (task.totalFocusTime || 0) + elapsed; task.updatedAt = new Date().toISOString(); }
      saveTasks();
      saveTimerSessions();
    }
  }
  resetTimer();
}

function resetTimer() {
  state.activeTimer = {
    taskId: null, type: 'focus',
    duration: state.pomodoroSettings.focusDuration,
    remaining: state.pomodoroSettings.focusDuration,
    intervalId: null, isRunning: false, startedAt: null
  };
  const timerEl = document.getElementById('task-timer');
  if (timerEl) timerEl.style.display = 'none';
  renderKanbanBoard();
}

function formatFocusTime(seconds) {
  if (!seconds || seconds < 60) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// --- Analytics ---

function renderTaskAnalytics() {
  const todayStr = new Date().toISOString().split('T')[0];

  const todaySessions = (state.timerSessions || []).filter(s => s.type === 'focus' && s.startedAt && s.startedAt.startsWith(todayStr));
  const todayFocus = todaySessions.reduce((sum, s) => sum + (s.duration || 0), 0);
  const todayCompleted = (state.tasks || []).filter(t => t.completedAt && t.completedAt.startsWith(todayStr)).length;

  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('analytics-today-focus', formatFocusTime(todayFocus));
  el('analytics-today-tasks', todayCompleted);
  el('analytics-today-sessions', todaySessions.length);

  // Weekly chart
  const chartEl = document.getElementById('analytics-weekly-chart');
  if (chartEl) {
    const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);

    const dailyTotals = dayNames.map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dStr = d.toISOString().split('T')[0];
      return (state.timerSessions || []).filter(s => s.type === 'focus' && s.startedAt && s.startedAt.startsWith(dStr)).reduce((sum, s) => sum + (s.duration || 0), 0);
    });

    const maxVal = Math.max(...dailyTotals, 1);
    chartEl.innerHTML = dailyTotals.map((val, i) => {
      const pct = Math.max((val / maxVal) * 100, 3);
      return `<div class="analytics-bar-wrap"><span class="analytics-bar-val">${formatFocusTime(val)}</span><div class="analytics-bar" style="height:${pct}%"></div><span class="analytics-bar-label">${dayNames[i]}</span></div>`;
    }).join('');
  }

  // Per task
  const perTaskEl = document.getElementById('analytics-per-task');
  if (perTaskEl) {
    const withTime = (state.tasks || []).filter(t => t.totalFocusTime > 0).sort((a, b) => b.totalFocusTime - a.totalFocusTime);
    perTaskEl.innerHTML = withTime.length === 0
      ? '<p style="color:var(--text-3);font-size:12px">Aucune session enregistrée</p>'
      : withTime.map(t => `<div class="analytics-task-row"><span class="analytics-task-name">${escapeHtml(t.title)}</span><span class="analytics-task-time">${formatFocusTime(t.totalFocusTime)}</span></div>`).join('');
  }

  lucide.createIcons();
}

// ===========================================================================
// TIMER PAGE — Page dédiée avec cercle, presets, stats
// ===========================================================================

function renderTimerPage() {
  // Populate task dropdown
  const sel = document.getElementById('timer-page-task');
  if (sel) {
    const activeTasks = (state.tasks || []).filter(t => t.status !== 'termine');
    sel.innerHTML = '<option value="">Aucune tâche liée</option>' +
      activeTasks.map(t => `<option value="${t.id}" ${state.activeTimer.taskId === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('');
  }

  // Update duration display
  updateTimerPageDuration();

  // Update timer display
  updateTimerPageDisplay();

  // Update button states
  updateTimerPageButtons();

  // Stats
  renderTimerPageStats();

  // Weekly chart
  renderTimerPageWeekly();

  // Recent sessions
  renderTimerPageRecent();

  // Session count
  const countEl = document.getElementById('timer-session-count');
  if (countEl) countEl.textContent = `Session ${state.pomodoroSettings.currentSessionCount} / ${state.pomodoroSettings.sessionsBeforeLong}`;

  // Running state
  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.toggle('running', state.activeTimer.isRunning);

  lucide.createIcons();
}

function updateTimerPageDuration() {
  const el = document.getElementById('timer-page-duration');
  const mins = Math.round(state.pomodoroSettings.focusDuration / 60);
  if (el) el.textContent = mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60 > 0 ? mins % 60 : ''}` : `${mins} min`;

  // Highlight active preset
  document.querySelectorAll('.timer-preset').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.minutes) === mins);
  });
}

function updateTimerPageDisplay() {
  const remaining = state.activeTimer.isRunning || state.activeTimer.remaining < state.activeTimer.duration
    ? state.activeTimer.remaining
    : state.pomodoroSettings.focusDuration;

  const min = Math.floor(Math.max(remaining, 0) / 60);
  const sec = Math.max(remaining, 0) % 60;
  const display = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;

  const displayEl = document.getElementById('timer-page-display');
  if (displayEl) displayEl.textContent = display;

  const labelEl = document.getElementById('timer-page-label');
  if (labelEl) labelEl.textContent = state.activeTimer.type === 'break' ? 'Pause' : 'Focus';

  // Circle progress
  const circumference = 2 * Math.PI * 90;
  const duration = state.activeTimer.isRunning ? state.activeTimer.duration : state.pomodoroSettings.focusDuration;
  const progress = duration > 0 ? (duration - Math.max(remaining, 0)) / duration : 0;
  const offset = circumference * (1 - progress);

  const progressEl = document.getElementById('timer-page-progress');
  if (progressEl) {
    progressEl.style.strokeDashoffset = offset;
    progressEl.classList.toggle('break-mode', state.activeTimer.type === 'break');
  }
}

function updateTimerPageButtons() {
  const startBtn = document.getElementById('btn-timer-page-start');
  const pauseBtn = document.getElementById('btn-timer-page-pause');
  const stopBtn = document.getElementById('btn-timer-page-stop');

  if (state.activeTimer.isRunning) {
    if (startBtn) startBtn.style.display = 'none';
    if (pauseBtn) pauseBtn.style.display = '';
    if (stopBtn) stopBtn.style.display = '';
  } else if (state.activeTimer.taskId && state.activeTimer.remaining < state.activeTimer.duration) {
    // Paused
    if (startBtn) { startBtn.style.display = ''; startBtn.querySelector('span').textContent = 'Reprendre'; }
    if (pauseBtn) pauseBtn.style.display = 'none';
    if (stopBtn) stopBtn.style.display = '';
  } else {
    if (startBtn) { startBtn.style.display = ''; startBtn.querySelector('span').textContent = 'Démarrer la session'; }
    if (pauseBtn) pauseBtn.style.display = 'none';
    if (stopBtn) stopBtn.style.display = 'none';
  }
}

function renderTimerPageStats() {
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = (state.timerSessions || []).filter(s => s.type === 'focus' && s.startedAt?.startsWith(todayStr));
  const todayFocus = todaySessions.reduce((sum, s) => sum + (s.duration || 0), 0);
  const todayCompleted = (state.tasks || []).filter(t => t.completedAt?.startsWith(todayStr)).length;

  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('timer-stat-focus', formatFocusTime(todayFocus) || '0m');
  el('timer-stat-sessions', todaySessions.filter(s => s.completed).length);
  el('timer-stat-tasks', todayCompleted);
}

function renderTimerPageWeekly() {
  const chartEl = document.getElementById('timer-weekly-chart');
  if (!chartEl) return;

  const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);

  const dailyTotals = dayNames.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dStr = d.toISOString().split('T')[0];
    return (state.timerSessions || []).filter(s => s.type === 'focus' && s.startedAt?.startsWith(dStr)).reduce((sum, s) => sum + (s.duration || 0), 0);
  });

  const maxVal = Math.max(...dailyTotals, 1);
  chartEl.innerHTML = dailyTotals.map((val, i) => {
    const pct = Math.max((val / maxVal) * 100, 3);
    return `<div class="analytics-bar-wrap"><span class="analytics-bar-val">${formatFocusTime(val) || '0m'}</span><div class="analytics-bar" style="height:${pct}%"></div><span class="analytics-bar-label">${dayNames[i]}</span></div>`;
  }).join('');
}

function renderTimerPageRecent() {
  const listEl = document.getElementById('timer-recent-list');
  if (!listEl) return;

  const recent = (state.timerSessions || [])
    .filter(s => s.type === 'focus')
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
    .slice(0, 10);

  if (recent.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-3);font-size:12px">Aucune session</p>';
    return;
  }

  listEl.innerHTML = recent.map(s => {
    const task = (state.tasks || []).find(t => t.id === s.taskId);
    const time = new Date(s.startedAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<div class="timer-recent-item">
      <span class="timer-recent-task">${task ? escapeHtml(task.title) : 'Sans tâche'}</span>
      <span class="timer-recent-dur">${formatFocusTime(s.duration)}</span>
      <span class="timer-recent-time">${time}</span>
    </div>`;
  }).join('');
}

// Override timer functions to also update the page

const _origTimerTick = timerTick;

// Patch the global timerTick to also refresh the page timer
function timerTickAndPage() {
  if (!state.activeTimer.isRunning) return;
  state.activeTimer.remaining -= 1;

  // Update small timer (tasks page)
  updateTimerDisplay();

  // Update big timer (timer page)
  updateTimerPageDisplay();

  if (state.activeTimer.remaining <= 0) completeTimerCycleWithAlert();
}

function completeTimerCycleWithAlert() {
  clearInterval(state.activeTimer.intervalId);

  // Enregistrer la session
  const session = {
    id: generateId(),
    taskId: state.activeTimer.taskId,
    startedAt: state.activeTimer.startedAt,
    endedAt: new Date().toISOString(),
    duration: state.activeTimer.duration,
    type: state.activeTimer.type,
    completed: true
  };
  state.timerSessions.push(session);

  if (state.activeTimer.type === 'focus') {
    const task = state.tasks.find(t => t.id === state.activeTimer.taskId);
    if (task) {
      task.totalFocusTime = (task.totalFocusTime || 0) + state.activeTimer.duration;
      task.updatedAt = new Date().toISOString();
    }
    state.pomodoroSettings.currentSessionCount++;
    saveTasks();
  }
  saveTimerSessions();

  // ALARME / ALERTE
  playTimerAlarm();

  if (state.activeTimer.type === 'focus') {
    // Notification système
    if (window.api?.notify) window.api.notify('Pomodoro terminé !', 'Temps de faire une pause.');
    startBreakFromPage();
  } else {
    if (window.api?.notify) window.api.notify('Pause terminée !', 'Prêt pour un nouveau focus ?');
    resetTimerFromPage();
  }
}

function playTimerAlarm() {
  // Jouer 3 bips via AudioContext
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 300, 600].forEach(delay => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      osc.type = 'sine';
      gain.gain.value = 0.3;
      osc.start(ctx.currentTime + delay / 1000);
      osc.stop(ctx.currentTime + delay / 1000 + 0.15);
    });
  } catch {}
}

function startTimerFromPage() {
  const taskId = document.getElementById('timer-page-task')?.value || null;

  if (state.activeTimer.isRunning) return;

  // Si on est en pause, reprendre
  if (state.activeTimer.taskId && state.activeTimer.remaining < state.activeTimer.duration) {
    resumeTimerFromPage();
    return;
  }

  // Arrêter tout timer existant
  if (state.activeTimer.intervalId) clearInterval(state.activeTimer.intervalId);

  const duration = state.pomodoroSettings.focusDuration;

  state.activeTimer = {
    taskId,
    type: 'focus',
    duration,
    remaining: duration,
    intervalId: null,
    isRunning: true,
    startedAt: new Date().toISOString()
  };

  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);

  // Update small timer bar too
  const timerEl = document.getElementById('task-timer');
  if (timerEl) timerEl.style.display = 'flex';
  const nameEl = document.getElementById('timer-task-name');
  const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
  if (nameEl) nameEl.textContent = task ? task.title : 'Session libre';

  updateTimerPageDisplay();
  updateTimerPageButtons();

  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.add('running');
}

function pauseTimerFromPage() {
  if (!state.activeTimer.isRunning) return;
  state.activeTimer.isRunning = false;
  clearInterval(state.activeTimer.intervalId);

  updateTimerPageButtons();

  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.remove('running');

  // Aussi le petit timer
  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = '';
  if (pauseBtn) pauseBtn.style.display = 'none';
}

function resumeTimerFromPage() {
  if (state.activeTimer.isRunning || state.activeTimer.remaining <= 0) return;
  state.activeTimer.isRunning = true;
  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);

  updateTimerPageButtons();

  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.add('running');

  const playBtn = document.getElementById('btn-timer-play');
  const pauseBtn = document.getElementById('btn-timer-pause');
  if (playBtn) playBtn.style.display = 'none';
  if (pauseBtn) pauseBtn.style.display = '';
}

function stopTimerFromPage() {
  clearInterval(state.activeTimer.intervalId);

  // Enregistrer session partielle si > 60s
  if (state.activeTimer.type === 'focus') {
    const elapsed = state.activeTimer.duration - state.activeTimer.remaining;
    if (elapsed > 60) {
      state.timerSessions.push({
        id: generateId(),
        taskId: state.activeTimer.taskId,
        startedAt: state.activeTimer.startedAt,
        endedAt: new Date().toISOString(),
        duration: elapsed,
        type: 'focus',
        completed: false
      });
      const task = state.tasks.find(t => t.id === state.activeTimer.taskId);
      if (task) { task.totalFocusTime = (task.totalFocusTime || 0) + elapsed; task.updatedAt = new Date().toISOString(); }
      saveTasks();
      saveTimerSessions();
    }
  }

  resetTimerFromPage();
}

function startBreakFromPage() {
  const isLong = state.pomodoroSettings.currentSessionCount >= state.pomodoroSettings.sessionsBeforeLong;
  const dur = isLong ? state.pomodoroSettings.longBreak : state.pomodoroSettings.shortBreak;
  if (isLong) state.pomodoroSettings.currentSessionCount = 0;

  state.activeTimer.type = 'break';
  state.activeTimer.duration = dur;
  state.activeTimer.remaining = dur;
  state.activeTimer.isRunning = true;
  state.activeTimer.startedAt = new Date().toISOString();

  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);

  updateTimerPageDisplay();
  updateTimerPageButtons();

  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.add('running');

  const countEl = document.getElementById('timer-session-count');
  if (countEl) countEl.textContent = `Session ${state.pomodoroSettings.currentSessionCount} / ${state.pomodoroSettings.sessionsBeforeLong}`;
}

function resetTimerFromPage() {
  state.activeTimer = {
    taskId: null, type: 'focus',
    duration: state.pomodoroSettings.focusDuration,
    remaining: state.pomodoroSettings.focusDuration,
    intervalId: null, isRunning: false, startedAt: null
  };

  const timerEl = document.getElementById('task-timer');
  if (timerEl) timerEl.style.display = 'none';

  const mainEl = document.querySelector('.timer-main');
  if (mainEl) mainEl.classList.remove('running');

  updateTimerPageDisplay();
  updateTimerPageButtons();
  renderTimerPageStats();
  renderTimerPageRecent();

  const countEl = document.getElementById('timer-session-count');
  if (countEl) countEl.textContent = `Session ${state.pomodoroSettings.currentSessionCount} / ${state.pomodoroSettings.sessionsBeforeLong}`;
}

function setTimerDuration(minutes) {
  if (state.activeTimer.isRunning) return;
  state.pomodoroSettings.focusDuration = minutes * 60;
  state.activeTimer.duration = minutes * 60;
  state.activeTimer.remaining = minutes * 60;
  updateTimerPageDuration();
  updateTimerPageDisplay();
}

// Also patch the startTimer from tasks page to use the new tick
const _origStartTimer = startTimer;
startTimer = function(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  if (state.activeTimer.isRunning) stopTimerFromPage();

  state.activeTimer = {
    taskId,
    type: 'focus',
    duration: state.pomodoroSettings.focusDuration,
    remaining: state.pomodoroSettings.focusDuration,
    intervalId: null,
    isRunning: true,
    startedAt: new Date().toISOString()
  };

  const timerEl = document.getElementById('task-timer');
  if (timerEl) timerEl.style.display = 'flex';
  const nameEl = document.getElementById('timer-task-name');
  if (nameEl) nameEl.textContent = task.title;

  state.activeTimer.intervalId = setInterval(timerTickAndPage, 1000);
  updateTimerDisplay();
  updateTimerPageDisplay();
  renderKanbanBoard();
};

function renderThumbnailStudio() {
  // Remplir le dropdown projets
  const projectSel = document.getElementById('studio-thumb-project');
  if (projectSel) {
    projectSel.innerHTML = '<option value="">— Aucun —</option>' +
      state.projects.map(p => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join('');
  }

  // Render la galerie depuis tous les projets
  renderStudioGallery();
  lucide.createIcons();
}

function renderStudioGallery() {
  const container = document.getElementById('studio-thumb-gallery');
  if (!container) return;

  const allThumbs = state.studioThumbnails || [];

  if (allThumbs.length === 0) {
    container.innerHTML = '<p style="color:var(--text-3);font-size:13px;">Aucune miniature générée. Utilise le générateur ci-dessus.</p>';
    return;
  }

  container.innerHTML = allThumbs.map(t => `
    <div class="thumb-gallery-card" data-thumb-url="${t.url}" data-prompt="${escapeHtml(t.prompt)}">
      <img src="${t.url}" alt="Miniature" loading="lazy" />
      <button class="thumb-delete" data-gallery-delete="${t.id}">
        <i data-lucide="x" style="width:12px;height:12px"></i>
      </button>
      <div class="thumb-gallery-info">
        <div class="thumb-gallery-model">${t.modelLabel}</div>
        <div>${escapeHtml(t.projectTitle || 'Sans projet')} · ${new Date(t.createdAt).toLocaleDateString('fr')}</div>
      </div>
    </div>
  `).join('');
}

async function generateStudioThumbnail() {
  const promptEl = document.getElementById('studio-thumb-prompt');
  const modelEl = document.getElementById('studio-thumb-model');
  const projectEl = document.getElementById('studio-thumb-project');
  const loading = document.getElementById('studio-thumb-loading');
  const empty = document.getElementById('studio-thumb-empty');
  const result = document.getElementById('studio-thumb-result');
  const btn = document.getElementById('btn-studio-generate');

  const prompt = promptEl?.value.trim();
  if (!prompt) { alert('Entre un prompt pour la miniature'); return; }

  const model = modelEl?.value || 'seedream';
  const projectId = projectEl?.value || undefined;
  const aspectRatio = document.getElementById('studio-thumb-ratio')?.value || 'landscape_16_9';

  if (empty) empty.style.display = 'none';
  if (result) result.style.display = 'none';
  if (loading) loading.style.display = 'flex';
  if (btn) btn.disabled = true;

  try {
    const body = {
      projectId,
      prompt,
      model,
      aspectRatio,
      referenceImage: _studioRefBase64 || undefined,
      faceImage: _studioFaceBase64 || undefined
    };

    const res = await window.api.backendRequest('POST', '/api/v1/thumbnails/generate', body);

    if (!res || !res.ok || !res.data?.success) {
      throw new Error(res?.data?.error || res?.error || 'Erreur de génération');
    }

    const thumb = res.data.data;

    // Toujours sauvegarder dans l'historique studio
    if (!state.studioThumbnails) state.studioThumbnails = [];
    thumb.projectId = projectId || null;
    thumb.projectTitle = projectId ? (state.projects.find(p => p.id === projectId)?.title || '') : '';
    state.studioThumbnails.unshift(thumb);
    window.api.save('studioThumbnails', state.studioThumbnails);

    // Aussi dans le projet si sélectionné
    if (projectId) {
      const project = state.projects.find(p => p.id === projectId);
      if (project) {
        if (!project.thumbnails) project.thumbnails = [];
        project.thumbnails.push(thumb);
        autoCheckThumbnailItem(projectId);
        saveProjects();
      }
    }

    // Afficher le résultat
    if (loading) loading.style.display = 'none';
    if (result) {
      result.style.display = 'block';
      const img = document.getElementById('studio-thumb-img');
      const meta = document.getElementById('studio-thumb-meta');
      const dlBtn = document.getElementById('btn-studio-download');
      if (img) img.src = thumb.url;
      if (meta) meta.textContent = `${thumb.modelLabel} — ${new Date(thumb.createdAt).toLocaleString('fr')}`;
      if (dlBtn) dlBtn.href = thumb.url;
    }

    renderStudioGallery();
    lucide.createIcons();
  } catch (err) {
    if (loading) loading.style.display = 'none';
    if (empty) empty.style.display = 'flex';
    alert('Miniature : ' + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function getPerformanceData() {
  // Collecter toutes les métriques de tous les projets publiés
  const perfData = [];
  state.projects.forEach(project => {
    project.cascade.forEach(item => {
      if (item.metrics && (item.metrics.views || item.metrics.likes || item.metrics.comments)) {
        perfData.push({
          projectTitle: project.title,
          pillar: project.pillar,
          contentType: item.type,
          contentLabel: item.label,
          platform: item.platform,
          metrics: item.metrics,
          engagement: (item.metrics.likes || 0) + (item.metrics.comments || 0) + (item.metrics.shares || 0),
          engagementRate: item.metrics.views > 0
            ? (((item.metrics.likes || 0) + (item.metrics.comments || 0) + (item.metrics.shares || 0)) / item.metrics.views * 100).toFixed(1)
            : 0
        });
      }
    });
  });
  return perfData;
}

async function suggestIdeasFromPerformance() {
  const perfData = getPerformanceData();
  const existingIdeas = state.ideas.map(i => i.title);

  const grid = document.getElementById('ideas-grid');
  const banner = document.createElement('div');
  banner.id = 'suggest-banner';
  banner.className = 'suggest-banner';
  banner.innerHTML = '<div class="script-loading-pulse"></div><span>Analyse des performances et génération de suggestions...</span>';
  if (grid) grid.parentNode.insertBefore(banner, grid);

  try {
    const res = await window.api.backendRequest('POST', '/api/v1/scripts/suggest', {
      performanceData: perfData,
      existingIdeas,
      pillars: ['education', 'portfolio', 'preuve', 'offres', 'mindset']
    });

    if (!res || !res.success) {
      throw new Error(res?.error || 'Erreur de suggestion');
    }

    // Importer les suggestions comme idées
    let added = 0;
    res.data.forEach(suggestion => {
      const idea = {
        id: generateId(),
        title: suggestion.title,
        pillar: suggestion.pillar || 'education',
        format: suggestion.format || '',
        potential: suggestion.potential || 'fort',
        category: suggestion.category || 'long',
        used: false,
        suggestedByAI: true
      };
      state.ideas.push(idea);
      added++;
    });

    if (added > 0) {
      saveIdeas();
      renderIdeas();
    }

    const b = document.getElementById('suggest-banner');
    if (b) {
      b.innerHTML = `<i data-lucide="check-circle"></i><span>${added} idée(s) suggérée(s) par l'IA basées sur vos performances</span>`;
      b.classList.add('classify-done');
      lucide.createIcons();
      setTimeout(() => b.remove(), 5000);
    }
  } catch (err) {
    const b = document.getElementById('suggest-banner');
    if (b) {
      b.innerHTML = `<i data-lucide="alert-circle"></i><span>${err.message}</span>`;
      b.classList.add('classify-error');
      lucide.createIcons();
      setTimeout(() => b.remove(), 5000);
    }
  }
}

function updatePlatformDropdown(format) {
  const platformSelect = document.getElementById('script-platform');
  if (!platformSelect) return;

  const platforms = filterPlatformsByFormat(format);
  platformSelect.innerHTML = platforms.map(p =>
    `<option value="${p.key}">${p.label}</option>`
  ).join('');
}

function updateProjectStatus(projectId) {
  const project = state.projects.find(p => p.id === projectId);
  if (!project) return;

  const allPublished = project.cascade.every(c => c.status === 'publie');
  const anyEnCours = project.cascade.some(c => c.status === 'en_cours');
  const anyPret = project.cascade.some(c => c.status === 'pret');
  const anyPublished = project.cascade.some(c => c.status === 'publie');

  if (allPublished) {
    project.status = 'publie';
    if (!project.publishedAt) {
      project.publishedAt = new Date().toISOString();
    }
    // Gamification: full cascade completed
    state._questFlags.cascadeCompleted = true;
  } else if (anyEnCours || anyPret || anyPublished) {
    project.status = 'en_cours';
  } else {
    project.status = 'a_faire';
  }

  saveProjects();
}

function deleteProject(projectId) {
  state.projects = state.projects.filter(p => p.id !== projectId);
  state.selectedProject = null;
  saveProjects();
  closeModal('modal-project-detail');
  renderCurrentView();
}

// ---------------------------------------------------------------------------
// Ideas CRUD
// ---------------------------------------------------------------------------

function createIdea(title, pillar, format, potential, category) {
  const idea = {
    id: generateId(),
    title,
    pillar,
    format: format || '',
    potential: potential || 'moyen',
    category: category || 'long',
    used: false
  };

  state.ideas.push(idea);
  saveIdeas();

  // Gamification: track idea creation
  state._questFlags.ideaAdded = true;
  checkQuests();
  checkAchievements();

  return idea;
}

function importIdeasFromJSON(jsonData) {
  let ideas;
  try {
    ideas = JSON.parse(jsonData);
  } catch (e) {
    alert('Fichier JSON invalide.');
    return [];
  }

  if (!Array.isArray(ideas)) {
    if (ideas.ideas) ideas = ideas.ideas;
    else if (ideas.data) ideas = ideas.data;
    else {
      alert('Format invalide. Le fichier doit contenir un tableau d\'idées.');
      return [];
    }
  }

  const importedIds = [];

  ideas.forEach(item => {
    const title = (item.title || item.titre || '').trim();
    if (!title) return;

    const idea = {
      id: generateId(),
      title,
      pillar: 'education', // sera écrasé par la classification IA
      format: item.format || '',
      potential: 'moyen',   // sera écrasé par la classification IA
      category: 'long',     // sera écrasé par la classification IA
      used: false
    };

    state.ideas.push(idea);
    importedIds.push(idea.id);
  });

  if (importedIds.length > 0) {
    saveIdeas();
    renderIdeas();
  }
  return importedIds;
}

async function autoClassifyIdeas(ideaIds) {
  // Trouver les idées à classifier
  const ideasToClassify = state.ideas
    .filter(i => ideaIds.includes(i.id))
    .map(i => ({ id: i.id, title: i.title, format: i.format }));

  if (ideasToClassify.length === 0) return;

  // Afficher l'indicateur de classification
  const grid = document.getElementById('ideas-grid');
  const banner = document.createElement('div');
  banner.id = 'classify-banner';
  banner.className = 'classify-banner';
  banner.innerHTML = '<div class="script-loading-pulse"></div><span>Classification IA en cours — ' + ideasToClassify.length + ' idée(s)...</span>';
  if (grid) grid.parentNode.insertBefore(banner, grid);

  try {
    const res = await window.api.backendRequest('POST', '/api/v1/scripts/classify', {
      ideas: ideasToClassify
    });

    if (!res || !res.success) {
      throw new Error(res?.error || 'Erreur de classification');
    }

    // Appliquer les résultats
    let updated = 0;
    res.data.forEach(classification => {
      const idea = state.ideas.find(i => i.id === classification.id);
      if (idea) {
        idea.pillar = classification.pillar;
        idea.potential = classification.potential;
        idea.category = classification.category;
        updated++;
      }
    });

    if (updated > 0) {
      saveIdeas();
      renderIdeas();
    }

    // Retirer le banner et afficher le résultat
    const b = document.getElementById('classify-banner');
    if (b) {
      b.innerHTML = `<i data-lucide="check-circle"></i><span>${updated} idée(s) classifiée(s) automatiquement par l'IA</span>`;
      b.classList.add('classify-done');
      lucide.createIcons();
      setTimeout(() => b.remove(), 4000);
    }
  } catch (err) {
    const b = document.getElementById('classify-banner');
    if (b) {
      b.innerHTML = `<i data-lucide="alert-circle"></i><span>Classification échouée : ${err.message}</span>`;
      b.classList.add('classify-error');
      lucide.createIcons();
      setTimeout(() => b.remove(), 5000);
    }
  }
}

function exportIdeasToJSON() {
  const data = JSON.stringify(state.ideas, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tribal-flow-idees-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function updateIdea(id, updates) {
  const idea = state.ideas.find(i => i.id === id);
  if (!idea) return;
  Object.assign(idea, updates);
  saveIdeas();
}

function deleteIdea(id) {
  state.ideas = state.ideas.filter(i => i.id !== id);
  saveIdeas();
}

function markIdeaUsed(id) {
  const idea = state.ideas.find(i => i.id === id);
  if (idea) {
    idea.used = true;
    saveIdeas();
  }
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

// --- Avatar / Photo de profil ---

function updateAvatarDisplay() {
  const avatarUrl = state.settings.avatarUrl || '';
  // Sidebar avatar
  const sbImg = document.getElementById('sidebar-avatar-img');
  const sbFallback = document.getElementById('sidebar-avatar-fallback');
  if (sbImg && sbFallback) {
    if (avatarUrl) {
      sbImg.src = avatarUrl;
      sbImg.style.display = 'block';
      sbFallback.style.display = 'none';
    } else {
      sbImg.style.display = 'none';
      sbFallback.style.display = '';
      const name = state.settings.name || 'TF';
      sbFallback.textContent = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'TF';
    }
  }
  // Settings preview
  const stImg = document.getElementById('settings-avatar-img');
  const stFallback = document.getElementById('settings-avatar-fallback');
  const removeBtn = document.getElementById('btn-remove-avatar');
  if (stImg && stFallback) {
    if (avatarUrl) {
      stImg.src = avatarUrl;
      stImg.style.display = 'block';
      stFallback.style.display = 'none';
      if (removeBtn) removeBtn.style.display = '';
    } else {
      stImg.style.display = 'none';
      stFallback.style.display = '';
      const name = state.settings.name || 'TF';
      stFallback.textContent = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'TF';
      if (removeBtn) removeBtn.style.display = 'none';
    }
  }
}

function handleAvatarUpload(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    // Redimensionner avant de stocker (max 128px)
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 128;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const min = Math.min(img.width, img.height);
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
      state.settings.avatarUrl = canvas.toDataURL('image/jpeg', 0.85);
      updateAvatarDisplay();
      saveSettings();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function renderSettings() {
  const elName = document.getElementById('settings-name');
  const elYoutube = document.getElementById('settings-goal-youtube');
  const elInstagram = document.getElementById('settings-goal-instagram');
  const elTiktok = document.getElementById('settings-goal-tiktok');
  const elFacebook = document.getElementById('settings-goal-facebook');
  const elX = document.getElementById('settings-goal-x');
  const elThreads = document.getElementById('settings-goal-threads');

  if (elName) elName.value = state.settings.name || '';
  updateAvatarDisplay();
  if (elYoutube) elYoutube.value = state.settings.goals.youtube || 0;
  if (elInstagram) elInstagram.value = state.settings.goals.instagram || 0;
  if (elTiktok) elTiktok.value = state.settings.goals.tiktok || 0;
  if (elFacebook) elFacebook.value = state.settings.goals.facebook || 0;
  if (elX) elX.value = state.settings.goals.x || 0;
  if (elThreads) elThreads.value = state.settings.goals.threads || 0;

  // Sound & notification settings
  const soundEl = document.getElementById('settings-sound');
  if (soundEl) soundEl.checked = state.soundEnabled;
  const notifEl = document.getElementById('settings-notif');
  if (notifEl) notifEl.checked = state.notifEnabled;
  const reminderEl = document.getElementById('settings-reminder-time');
  if (reminderEl) reminderEl.value = state.reminderTime;

  // Backend settings
  const backendUrlEl = document.getElementById('settings-backend-url');
  if (backendUrlEl) backendUrlEl.value = state.settings.backendUrl || '';
  const backendKeyEl = document.getElementById('settings-backend-key');
  if (backendKeyEl) backendKeyEl.value = state.settings.backendApiKey || '';

  // YouTube settings
  const ytKeyEl = document.getElementById('settings-youtube-key');
  if (ytKeyEl) ytKeyEl.value = state.settings.youtubeApiKey || '';
  const ytChannelEl = document.getElementById('settings-youtube-channel');
  if (ytChannelEl) ytChannelEl.value = state.settings.youtubeChannelId || '';

  // OpenRouter settings
  const orKeyEl = document.getElementById('settings-openrouter-key');
  if (orKeyEl) orKeyEl.value = state.settings.openrouterApiKey || '';
  const orModelEl = document.getElementById('settings-openrouter-model');
  if (orModelEl) orModelEl.value = state.settings.openrouterDefaultModel || 'anthropic/claude-sonnet-4-6';

  // Fal.ai settings
  const falKeyEl = document.getElementById('settings-fal-key');
  if (falKeyEl) falKeyEl.value = state.settings.falApiKey || '';

  // Load custom prompts into textareas
  const customPrompts = state.settings.customPrompts || {};
  const promptKeys = ['system', 'youtube_long', 'youtube_short', 'tiktok', 'instagram_reel', 'facebook_short', 'desc_youtube_long', 'desc_youtube_short', 'desc_tiktok', 'desc_instagram_reel', 'desc_facebook_short'];
  promptKeys.forEach(key => {
    const el = document.getElementById(`settings-prompt-${key}`);
    if (el) el.value = customPrompts[key] || '';
  });
}

function handleSaveSettings() {
  const elName = document.getElementById('settings-name');
  const elYoutube = document.getElementById('settings-goal-youtube');
  const elInstagram = document.getElementById('settings-goal-instagram');
  const elTiktok = document.getElementById('settings-goal-tiktok');
  const elFacebook = document.getElementById('settings-goal-facebook');
  const elX = document.getElementById('settings-goal-x');
  const elThreads = document.getElementById('settings-goal-threads');

  if (elName) state.settings.name = elName.value.trim();
  if (elYoutube) state.settings.goals.youtube = parseInt(elYoutube.value) || 0;
  if (elInstagram) state.settings.goals.instagram = parseInt(elInstagram.value) || 0;
  if (elTiktok) state.settings.goals.tiktok = parseInt(elTiktok.value) || 0;
  if (elFacebook) state.settings.goals.facebook = parseInt(elFacebook.value) || 0;
  if (elX) state.settings.goals.x = parseInt(elX.value) || 0;
  if (elThreads) state.settings.goals.threads = parseInt(elThreads.value) || 0;

  // Save sound & notification settings
  const soundEl = document.getElementById('settings-sound');
  if (soundEl) state.soundEnabled = soundEl.checked;
  const notifEl = document.getElementById('settings-notif');
  if (notifEl) state.notifEnabled = notifEl.checked;
  const reminderEl = document.getElementById('settings-reminder-time');
  if (reminderEl) state.reminderTime = reminderEl.value || '09:00';

  // Save backend settings
  const backendUrlEl = document.getElementById('settings-backend-url');
  if (backendUrlEl) state.settings.backendUrl = backendUrlEl.value.trim();
  const backendKeyEl = document.getElementById('settings-backend-key');
  if (backendKeyEl) state.settings.backendApiKey = backendKeyEl.value.trim();

  // Save YouTube settings
  const ytKeyEl = document.getElementById('settings-youtube-key');
  if (ytKeyEl) state.settings.youtubeApiKey = ytKeyEl.value.trim();
  const ytChannelEl = document.getElementById('settings-youtube-channel');
  if (ytChannelEl) state.settings.youtubeChannelId = ytChannelEl.value.trim();

  // Save OpenRouter settings
  const orKeyEl = document.getElementById('settings-openrouter-key');
  if (orKeyEl) state.settings.openrouterApiKey = orKeyEl.value.trim();
  const orModelEl = document.getElementById('settings-openrouter-model');
  if (orModelEl) state.settings.openrouterDefaultModel = orModelEl.value;

  // Save Fal.ai settings
  const falKeyEl = document.getElementById('settings-fal-key');
  if (falKeyEl) state.settings.falApiKey = falKeyEl.value.trim();

  // Save custom prompts
  if (!state.settings.customPrompts) state.settings.customPrompts = {};
  const promptKeys = ['system', 'youtube_long', 'youtube_short', 'tiktok', 'instagram_reel', 'facebook_short', 'desc_youtube_long', 'desc_youtube_short', 'desc_tiktok', 'desc_instagram_reel', 'desc_facebook_short'];
  promptKeys.forEach(key => {
    const el = document.getElementById(`settings-prompt-${key}`);
    if (el) {
      const val = el.value.trim();
      if (val) {
        state.settings.customPrompts[key] = val;
      } else {
        delete state.settings.customPrompts[key];
      }
    }
  });

  saveSettings();
  saveGamificationSettings();

  // Gamification: track KPI update
  state._questFlags.kpisUpdated = true;
  checkQuests();

  // Visual feedback
  const btn = document.getElementById('btn-save-settings');
  if (btn) {
    const origHTML = btn.innerHTML;
    btn.innerHTML = '<i data-lucide="check"></i><span>Sauvegarde !</span>';
    btn.classList.add('saved');
    lucide.createIcons();
    setTimeout(() => {
      btn.innerHTML = origHTML;
      btn.classList.remove('saved');
      lucide.createIcons();
    }, 1500);
  }
}

// ---------------------------------------------------------------------------
// Populate idea select in new project modal
// ---------------------------------------------------------------------------

function populateIdeaSelect() {
  const select = document.getElementById('input-project-idea');
  if (!select) return;

  const unusedIdeas = state.ideas.filter(i => !i.used);

  select.innerHTML = '<option value="">-- Aucune --</option>' +
    unusedIdeas.map(idea => {
      const pillarLabel = PILLAR_LABELS[idea.pillar] || idea.pillar;
      return `<option value="${idea.id}">[${pillarLabel}] ${escapeHtml(idea.title)}</option>`;
    }).join('');
}

// ---------------------------------------------------------------------------
// Edit Idea Modal
// ---------------------------------------------------------------------------

function openEditIdeaModal(ideaId) {
  const idea = state.ideas.find(i => i.id === ideaId);
  if (!idea) return;

  const elId = document.getElementById('edit-idea-id');
  const elTitle = document.getElementById('edit-idea-title');
  const elPillar = document.getElementById('edit-idea-pillar');
  const elFormat = document.getElementById('edit-idea-format');
  const elPotential = document.getElementById('edit-idea-potential');
  const elCategory = document.getElementById('edit-idea-category');

  if (elId) elId.value = ideaId;
  if (elTitle) elTitle.value = idea.title;
  if (elPillar) elPillar.value = idea.pillar;
  if (elFormat) elFormat.value = idea.format || '';
  if (elPotential) elPotential.value = idea.potential;
  if (elCategory) elCategory.value = idea.category || 'long';

  openModal('modal-edit-idea');
}

// ---------------------------------------------------------------------------
// Create project from idea (shortcut)
// ---------------------------------------------------------------------------

function createProjectFromIdea(ideaId) {
  const idea = state.ideas.find(i => i.id === ideaId);
  if (!idea) return;

  // Pre-fill the new project modal
  const elTitle = document.getElementById('input-project-title');
  const elPillar = document.getElementById('input-project-pillar');
  const elWeek = document.getElementById('input-project-week');
  const elIdea = document.getElementById('input-project-idea');

  if (elTitle) elTitle.value = idea.title;
  if (elPillar) elPillar.value = idea.pillar;
  if (elWeek) elWeek.value = getCurrentWeekNumber();

  populateIdeaSelect();
  if (elIdea) elIdea.value = ideaId;

  openModal('modal-new-project');
}

// ---------------------------------------------------------------------------
// MCP Documentation
// ---------------------------------------------------------------------------

const MCP_TOOLS_DATA = [
  { cat: 'Projets', icon: 'folder-open', color: '#3B82F6', tools: [
    { name: 'get_projects', desc: 'Liste tous les projets video avec statut, progression cascade et checklist.', params: [] },
    { name: 'get_project', desc: 'Retourne les details complets d\'un projet : cascade (10 contenus), checklist, notes.', params: [{ n: 'id', t: 'string', r: true }] },
    { name: 'create_project', desc: 'Cree un projet avec cascade automatique (10 contenus) et checklist de production.', params: [{ n: 'title', t: 'string', r: true }, { n: 'pillar', t: 'enum', r: true }, { n: 'weekNumber', t: 'number', r: false }, { n: 'notes', t: 'string', r: false }] },
    { name: 'update_project', desc: 'Met a jour les metadonnees d\'un projet (titre, notes, pilier).', params: [{ n: 'id', t: 'string', r: true }, { n: 'title', t: 'string', r: false }, { n: 'notes', t: 'string', r: false }, { n: 'pillar', t: 'enum', r: false }] },
    { name: 'delete_project', desc: 'Supprime un projet par son ID.', params: [{ n: 'id', t: 'string', r: true }] },
    { name: 'update_project_status', desc: 'Met a jour le statut d\'un element de la cascade (0-9).', params: [{ n: 'projectId', t: 'string', r: true }, { n: 'cascadeIndex', t: 'number', r: true }, { n: 'status', t: 'enum', r: true }] },
    { name: 'toggle_checklist', desc: 'Coche ou decoche un item de la checklist de production.', params: [{ n: 'projectId', t: 'string', r: true }, { n: 'checklistId', t: 'string', r: true }, { n: 'done', t: 'boolean', r: true }] }
  ]},
  { cat: 'Idees', icon: 'sparkles', color: '#F59E0B', tools: [
    { name: 'get_ideas', desc: 'Liste les idees de contenu. Filtrable par pilier et statut d\'utilisation.', params: [{ n: 'pillar', t: 'enum', r: false }, { n: 'unused_only', t: 'boolean', r: false }] },
    { name: 'create_idea', desc: 'Ajoute une nouvelle idee a la banque d\'idees.', params: [{ n: 'title', t: 'string', r: true }, { n: 'pillar', t: 'enum', r: true }, { n: 'format', t: 'string', r: false }, { n: 'potential', t: 'enum', r: false }, { n: 'category', t: 'enum', r: false }] },
    { name: 'delete_idea', desc: 'Supprime une idee par son ID.', params: [{ n: 'id', t: 'string', r: true }] }
  ]},
  { cat: 'Taches & Kanban', icon: 'check-square', color: '#8B5CF6', tools: [
    { name: 'get_tasks', desc: 'Liste les taches du kanban. Filtrable par statut et priorite.', params: [{ n: 'status', t: 'enum', r: false }, { n: 'priority', t: 'enum', r: false }] },
    { name: 'create_task', desc: 'Cree une tache dans le kanban (defaut: A faire, priorite moyenne).', params: [{ n: 'title', t: 'string', r: true }, { n: 'description', t: 'string', r: false }, { n: 'status', t: 'enum', r: false }, { n: 'priority', t: 'enum', r: false }, { n: 'dueDate', t: 'string', r: false }, { n: 'projectId', t: 'string', r: false }] },
    { name: 'update_task', desc: 'Met a jour une tache (titre, statut, priorite, echeance, projet).', params: [{ n: 'id', t: 'string', r: true }, { n: 'title', t: 'string', r: false }, { n: 'status', t: 'enum', r: false }, { n: 'priority', t: 'enum', r: false }, { n: 'dueDate', t: 'string', r: false }] },
    { name: 'delete_task', desc: 'Supprime une tache du kanban.', params: [{ n: 'id', t: 'string', r: true }] }
  ]},
  { cat: 'Timer & Pomodoro', icon: 'timer', color: '#EC4899', tools: [
    { name: 'get_timer_sessions', desc: 'Liste les sessions de timer/pomodoro enregistrees.', params: [{ n: 'limit', t: 'number', r: false }] },
    { name: 'create_timer_session', desc: 'Enregistre une session de timer completee.', params: [{ n: 'duration', t: 'number', r: true }, { n: 'taskId', t: 'string', r: false }, { n: 'type', t: 'enum', r: false }] }
  ]},
  { cat: 'Scripts IA', icon: 'pen-tool', color: '#10B981', tools: [
    { name: 'generate_script', desc: 'Genere un script video via OpenRouter pour un projet (5 plateformes supportees).', params: [{ n: 'projectId', t: 'string', r: true }, { n: 'platform', t: 'enum', r: true }, { n: 'model', t: 'string', r: false }] }
  ]},
  { cat: 'Miniatures', icon: 'image', color: '#F97316', tools: [
    { name: 'generate_thumbnail', desc: 'Genere une miniature via Fal.ai (Seedream ou Nano Banana Pro).', params: [{ n: 'prompt', t: 'string', r: true }, { n: 'projectId', t: 'string', r: false }, { n: 'model', t: 'enum', r: false }, { n: 'aspectRatio', t: 'enum', r: false }] }
  ]},
  { cat: 'YouTube', icon: 'youtube', color: '#FF0000', tools: [
    { name: 'sync_youtube', desc: 'Synchronise les stats YouTube (vues, likes, commentaires) pour un projet.', params: [{ n: 'projectId', t: 'string', r: true }] }
  ]},
  { cat: 'Profil & Gamification', icon: 'trophy', color: '#EAB308', tools: [
    { name: 'get_profile', desc: 'Retourne le profil : XP, niveau, streak, achievements.', params: [] },
    { name: 'add_xp', desc: 'Ajoute des XP au profil avec level-up automatique.', params: [{ n: 'amount', t: 'number', r: true }, { n: 'reason', t: 'string', r: false }] },
    { name: 'get_stats', desc: 'Retourne les KPIs : projets, publications, streak, audience, gamification.', params: [] },
    { name: 'get_quests', desc: 'Retourne les 4 quetes quotidiennes avec leur progression.', params: [] },
    { name: 'complete_quest', desc: 'Complete une quete et attribue les XP (+200 bonus si toutes completees).', params: [{ n: 'questId', t: 'string', r: true }] }
  ]},
  { cat: 'Calendrier', icon: 'calendar-days', color: '#06B6D4', tools: [
    { name: 'get_calendar', desc: 'Retourne le calendrier de la semaine avec les projets et contenus planifies.', params: [] }
  ]},
  { cat: 'Recherche', icon: 'search', color: '#6366F1', tools: [
    { name: 'search_content', desc: 'Recherche dans les projets et idees par mot-cle.', params: [{ n: 'query', t: 'string', r: true }] }
  ]},
  { cat: 'Parametres', icon: 'settings', color: '#64748B', tools: [
    { name: 'get_settings', desc: 'Retourne les parametres (objectifs KPI, cles API masquees).', params: [] },
    { name: 'update_settings', desc: 'Met a jour les parametres (goals, cles API, modeles).', params: [{ n: 'goals', t: 'object', r: false }, { n: 'name', t: 'string', r: false }, { n: 'openrouterApiKey', t: 'string', r: false }, { n: 'falApiKey', t: 'string', r: false }] }
  ]}
];

function renderMcpDocs() {
  const container = document.getElementById('mcp-categories');
  if (!container) return;

  const totalTools = MCP_TOOLS_DATA.reduce((s, c) => s + c.tools.length, 0);
  const countEl = document.getElementById('mcp-tool-count');
  if (countEl) countEl.textContent = `${totalTools} outils`;

  container.innerHTML = MCP_TOOLS_DATA.map((cat, ci) => `
    <div class="mcp-category" data-cat="${ci}">
      <div class="mcp-cat-head" data-toggle-cat="${ci}">
        <div class="mcp-cat-icon" style="background:${cat.color}15;color:${cat.color}"><i data-lucide="${cat.icon}"></i></div>
        <span class="mcp-cat-name">${cat.cat}</span>
        <span class="mcp-cat-count">${cat.tools.length}</span>
        <span class="mcp-cat-chevron open" data-chevron="${ci}"><i data-lucide="chevron-right"></i></span>
      </div>
      <div class="mcp-cat-tools" data-tools-cat="${ci}">
        ${cat.tools.map(tool => `
          <div class="mcp-tool-card">
            <div class="mcp-tool-name">${tool.name}</div>
            <div class="mcp-tool-desc">${tool.desc}</div>
            ${tool.params.length > 0 ? `<div class="mcp-tool-params">
              ${tool.params.map(p => `<span class="mcp-param ${p.r ? 'required' : ''}">${p.n}<span class="mcp-param-type">${p.t}</span></span>`).join('')}
            </div>` : '<div class="mcp-tool-params"><span class="mcp-param" style="opacity:0.5">aucun parametre</span></div>'}
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  lucide.createIcons();

  // Toggle categories
  container.querySelectorAll('.mcp-cat-head').forEach(head => {
    head.addEventListener('click', () => {
      const ci = head.dataset.toggleCat;
      const tools = container.querySelector(`[data-tools-cat="${ci}"]`);
      const chevron = container.querySelector(`[data-chevron="${ci}"]`);
      if (tools) tools.classList.toggle('collapsed');
      if (chevron) chevron.classList.toggle('open');
    });
  });

  // Search
  const searchEl = document.getElementById('mcp-search');
  if (searchEl) {
    searchEl.oninput = () => {
      const q = searchEl.value.toLowerCase().trim();
      container.querySelectorAll('.mcp-tool-card').forEach(card => {
        const name = card.querySelector('.mcp-tool-name')?.textContent || '';
        const desc = card.querySelector('.mcp-tool-desc')?.textContent || '';
        card.style.display = (!q || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q)) ? '' : 'none';
      });
      // Show categories that have visible tools
      container.querySelectorAll('.mcp-category').forEach(cat => {
        const visibleTools = cat.querySelectorAll('.mcp-tool-card:not([style*="display: none"])');
        cat.style.display = (!q || visibleTools.length > 0) ? '' : 'none';
        // Auto-expand when searching
        if (q && visibleTools.length > 0) {
          cat.querySelector('.mcp-cat-tools')?.classList.remove('collapsed');
          cat.querySelector('.mcp-cat-chevron')?.classList.add('open');
        }
      });
    };
  }
}

// ---------------------------------------------------------------------------
// Event Listeners
// ---------------------------------------------------------------------------

function setupEventListeners() {
  // --- Navigation ---
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view) navigateTo(view);
    });
  });

  // --- Theme Toggle ---
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  // --- New Project ---
  const btnNewProject = document.getElementById('btn-new-project');
  if (btnNewProject) {
    btnNewProject.addEventListener('click', () => {
      const elTitle = document.getElementById('input-project-title');
      const elPillar = document.getElementById('input-project-pillar');
      const elWeek = document.getElementById('input-project-week');
      const elNotes = document.getElementById('input-project-notes');

      if (elTitle) elTitle.value = '';
      if (elPillar) elPillar.value = 'education';
      if (elWeek) elWeek.value = getCurrentWeekNumber();
      if (elNotes) elNotes.value = '';

      populateIdeaSelect();
      openModal('modal-new-project');
    });
  }

  // --- Create Project ---
  const btnCreateProject = document.getElementById('btn-create-project');
  if (btnCreateProject) {
    btnCreateProject.addEventListener('click', () => {
      const title = document.getElementById('input-project-title')?.value.trim();
      const pillar = document.getElementById('input-project-pillar')?.value;
      const week = document.getElementById('input-project-week')?.value;
      const notes = document.getElementById('input-project-notes')?.value.trim();
      const ideaId = document.getElementById('input-project-idea')?.value || null;

      if (!title) {
        document.getElementById('input-project-title')?.focus();
        return;
      }

      createProject(title, pillar, week, notes, ideaId);
      closeModal('modal-new-project');
      renderCurrentView();
    });
  }

  // --- Cancel Project ---
  const btnCancelProject = document.getElementById('btn-cancel-project');
  if (btnCancelProject) {
    btnCancelProject.addEventListener('click', () => closeModal('modal-new-project'));
  }

  // --- Import/Export Ideas ---
  const btnImport = document.getElementById('btn-import-ideas');
  const inputImport = document.getElementById('input-import-ideas');
  if (btnImport && inputImport) {
    btnImport.addEventListener('click', () => inputImport.click());
    inputImport.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const importedIds = importIdeasFromJSON(ev.target.result);
        if (importedIds.length > 0) {
          // Lancer la classification IA automatiquement
          autoClassifyIdeas(importedIds);
        }
        inputImport.value = '';
      };
      reader.readAsText(file);
    });
  }
  const btnExport = document.getElementById('btn-export-ideas');
  if (btnExport) {
    btnExport.addEventListener('click', exportIdeasToJSON);
  }

  // --- Suggestions IA ---
  const btnSuggest = document.getElementById('btn-suggest-ideas');
  if (btnSuggest) {
    btnSuggest.addEventListener('click', suggestIdeasFromPerformance);
  }

  // --- Sync YouTube ---
  const btnSyncYT = document.getElementById('btn-sync-youtube');
  if (btnSyncYT) {
    btnSyncYT.addEventListener('click', () => {
      if (!state.selectedProject) return;
      syncYouTubeStats(state.selectedProject.id);
    });
  }

  // --- Performance metrics auto-save ---
  const perfGrid = document.getElementById('detail-perf-grid');
  if (perfGrid) {
    let perfTimeout = null;
    perfGrid.addEventListener('input', (e) => {
      const input = e.target.closest('.perf-input');
      if (!input || !state.selectedProject) return;

      const row = input.closest('.perf-row');
      const cascadeId = row?.dataset.cascadeId;
      const metric = input.dataset.metric;
      if (!cascadeId || !metric) return;

      clearTimeout(perfTimeout);
      perfTimeout = setTimeout(() => {
        const item = state.selectedProject.cascade.find(c => c.id === cascadeId);
        if (item) {
          if (!item.metrics) item.metrics = {};
          item.metrics[metric] = parseInt(input.value) || 0;
          saveProjects();
        }
      }, 500);
    });
  }

  // --- New Idea ---
  const btnNewIdea = document.getElementById('btn-new-idea');
  if (btnNewIdea) {
    btnNewIdea.addEventListener('click', () => {
      const elTitle = document.getElementById('input-idea-title');
      const elPillar = document.getElementById('input-idea-pillar');
      const elFormat = document.getElementById('input-idea-format');
      const elPotential = document.getElementById('input-idea-potential');
      const elCategory = document.getElementById('input-idea-category');

      if (elTitle) elTitle.value = '';
      if (elPillar) elPillar.value = 'education';
      if (elFormat) elFormat.value = '';
      if (elPotential) elPotential.value = 'moyen';
      if (elCategory) elCategory.value = 'long';

      openModal('modal-new-idea');
    });
  }

  // --- Create Idea ---
  const btnCreateIdea = document.getElementById('btn-create-idea');
  if (btnCreateIdea) {
    btnCreateIdea.addEventListener('click', () => {
      const title = document.getElementById('input-idea-title')?.value.trim();
      const pillar = document.getElementById('input-idea-pillar')?.value;
      const format = document.getElementById('input-idea-format')?.value.trim();
      const potential = document.getElementById('input-idea-potential')?.value;
      const category = document.getElementById('input-idea-category')?.value;

      if (!title) {
        document.getElementById('input-idea-title')?.focus();
        return;
      }

      createIdea(title, pillar, format, potential, category);
      closeModal('modal-new-idea');
      renderIdeas();
    });
  }

  // --- Cancel Idea ---
  const btnCancelIdea = document.getElementById('btn-cancel-idea');
  if (btnCancelIdea) {
    btnCancelIdea.addEventListener('click', () => closeModal('modal-new-idea'));
  }

  // --- Save Idea (edit modal) ---
  const btnSaveIdea = document.getElementById('btn-save-idea');
  if (btnSaveIdea) {
    btnSaveIdea.addEventListener('click', () => {
      const ideaId = document.getElementById('edit-idea-id')?.value;
      if (!ideaId) return;

      const title = document.getElementById('edit-idea-title')?.value.trim();
      const pillar = document.getElementById('edit-idea-pillar')?.value;
      const format = document.getElementById('edit-idea-format')?.value.trim();
      const potential = document.getElementById('edit-idea-potential')?.value;
      const category = document.getElementById('edit-idea-category')?.value;

      if (!title) {
        document.getElementById('edit-idea-title')?.focus();
        return;
      }

      updateIdea(ideaId, { title, pillar, format, potential, category });
      closeModal('modal-edit-idea');
      renderIdeas();
    });
  }

  // --- Delete Idea ---
  const btnDeleteIdea = document.getElementById('btn-delete-idea');
  if (btnDeleteIdea) {
    btnDeleteIdea.addEventListener('click', () => {
      const ideaId = document.getElementById('edit-idea-id')?.value;
      if (!ideaId) return;

      if (confirm('Supprimer cette idee ?')) {
        deleteIdea(ideaId);
        closeModal('modal-edit-idea');
        renderIdeas();
      }
    });
  }

  // --- Cancel Edit Idea ---
  const btnCancelEditIdea = document.getElementById('btn-cancel-edit-idea');
  if (btnCancelEditIdea) {
    btnCancelEditIdea.addEventListener('click', () => closeModal('modal-edit-idea'));
  }

  // --- Close Project Detail ---
  const btnCloseDetail = document.getElementById('btn-close-detail');
  if (btnCloseDetail) {
    btnCloseDetail.addEventListener('click', () => {
      closeModal('modal-project-detail');
      state.selectedProject = null;
      renderCurrentView();
    });
  }

  // --- Delete Project ---
  const btnDeleteProject = document.getElementById('btn-delete-project');
  if (btnDeleteProject) {
    btnDeleteProject.addEventListener('click', () => {
      if (!state.selectedProject) return;
      if (confirm('Supprimer ce projet et toute sa cascade ?')) {
        deleteProject(state.selectedProject.id);
      }
    });
  }

  // --- Save Settings ---
  const btnSaveSettings = document.getElementById('btn-save-settings');
  if (btnSaveSettings) {
    btnSaveSettings.addEventListener('click', handleSaveSettings);
  }

  // --- Avatar Upload ---
  const btnUploadAvatar = document.getElementById('btn-upload-avatar');
  const avatarFileInput = document.getElementById('avatar-file-input');
  const settingsAvatarPreview = document.getElementById('settings-avatar-preview');
  if (btnUploadAvatar && avatarFileInput) {
    btnUploadAvatar.addEventListener('click', () => avatarFileInput.click());
    if (settingsAvatarPreview) settingsAvatarPreview.addEventListener('click', () => avatarFileInput.click());
    avatarFileInput.addEventListener('change', () => {
      if (avatarFileInput.files[0]) handleAvatarUpload(avatarFileInput.files[0]);
      avatarFileInput.value = '';
    });
  }
  const btnRemoveAvatar = document.getElementById('btn-remove-avatar');
  if (btnRemoveAvatar) {
    btnRemoveAvatar.addEventListener('click', () => {
      state.settings.avatarUrl = '';
      updateAvatarDisplay();
      saveSettings();
    });
  }

  // --- Settings: Sound toggle live binding ---
  const settingsSound = document.getElementById('settings-sound');
  if (settingsSound) {
    settingsSound.addEventListener('change', () => {
      state.soundEnabled = settingsSound.checked;
      saveGamificationSettings();
    });
  }

  // --- Settings: Notification toggle live binding ---
  const settingsNotif = document.getElementById('settings-notif');
  if (settingsNotif) {
    settingsNotif.addEventListener('change', () => {
      state.notifEnabled = settingsNotif.checked;
      saveGamificationSettings();
    });
  }

  // --- Settings: Reminder time live binding ---
  const settingsReminder = document.getElementById('settings-reminder-time');
  if (settingsReminder) {
    settingsReminder.addEventListener('change', () => {
      state.reminderTime = settingsReminder.value || '09:00';
      saveGamificationSettings();
    });
  }

  // --- Backend Sync Buttons ---
  const syncStatus = document.getElementById('sync-status');

  function showSyncStatus(msg, type) {
    if (!syncStatus) return;
    syncStatus.textContent = msg;
    syncStatus.className = 'sync-status ' + type;
  }

  const btnTest = document.getElementById('btn-backend-test');
  if (btnTest) {
    btnTest.addEventListener('click', async () => {
      showSyncStatus('Connexion en cours...', 'info');
      handleSaveSettings();
      const result = await window.api.backendHealth();
      if (result.ok) {
        showSyncStatus(`Connecte ! Serveur: ${result.data.service} v${result.data.version} — Uptime: ${result.data.uptime}s`, 'ok');
        playSound('complete');
      } else {
        showSyncStatus(`Erreur: ${result.error}`, 'error');
      }
    });
  }

  const btnPush = document.getElementById('btn-backend-push');
  if (btnPush) {
    btnPush.addEventListener('click', async () => {
      showSyncStatus('Envoi des donnees...', 'info');
      handleSaveSettings();
      const result = await window.api.backendPush();
      if (result.ok) {
        const synced = Object.keys(result.results).join(', ');
        showSyncStatus(`Donnees envoyees: ${synced}`, 'ok');
        playSound('quest');
        showToast('Sync', 'Donnees envoyees au serveur', 'green');
      } else {
        showSyncStatus(`Erreur: ${result.error}`, 'error');
      }
    });
  }

  const btnPull = document.getElementById('btn-backend-pull');
  if (btnPull) {
    btnPull.addEventListener('click', async () => {
      showSyncStatus('Reception des donnees...', 'info');
      handleSaveSettings();
      const result = await window.api.backendPull();
      if (result.ok) {
        const synced = Object.keys(result.results).join(', ');
        showSyncStatus(`Donnees recues: ${synced}`, 'ok');
        playSound('quest');
        showToast('Sync', 'Donnees recues du serveur — Rechargement...', 'green');
        // Reload data
        setTimeout(() => location.reload(), 1500);
      } else {
        showSyncStatus(`Erreur: ${result.error}`, 'error');
      }
    });
  }

  // --- Pipeline Filters ---
  const filterStatus = document.getElementById('filter-status');
  const filterPillar = document.getElementById('filter-pillar');

  if (filterStatus) {
    filterStatus.addEventListener('change', () => {
      if (state.currentView === 'pipeline') renderPipeline();
    });
  }
  if (filterPillar) {
    filterPillar.addEventListener('change', () => {
      if (state.currentView === 'pipeline') renderPipeline();
    });
  }

  // --- Ideas Filters ---
  const filterIdeaPillar = document.getElementById('filter-idea-pillar');
  const filterIdeaPotential = document.getElementById('filter-idea-potential');
  const searchIdeas = document.getElementById('search-ideas');

  if (filterIdeaPillar) filterIdeaPillar.addEventListener('change', renderIdeasGrid);
  if (filterIdeaPotential) filterIdeaPotential.addEventListener('change', renderIdeasGrid);
  if (searchIdeas) searchIdeas.addEventListener('input', renderIdeasGrid);

  // --- Calendar Nav ---
  const btnCalPrev = document.getElementById('btn-cal-prev');
  const btnCalNext = document.getElementById('btn-cal-next');

  if (btnCalPrev) {
    btnCalPrev.addEventListener('click', () => {
      state.calendarWeekOffset--;
      renderCalendar();
    });
  }
  if (btnCalNext) {
    btnCalNext.addEventListener('click', () => {
      state.calendarWeekOffset++;
      renderCalendar();
    });
  }

  // --- Event Delegation: Pipeline project cards ---
  const pipelineContainer = document.getElementById('pipeline-projects');
  if (pipelineContainer) {
    pipelineContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.proj-card');
      if (card) {
        const projectId = card.dataset.id;
        if (projectId) openProjectDetail(projectId);
      }
    });
  }

  // --- Event Delegation: Dashboard project cards ---
  const dashboardContainer = document.getElementById('dashboard-projects');
  if (dashboardContainer) {
    dashboardContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.proj-card');
      if (card) {
        const projectId = card.dataset.id;
        if (projectId) openProjectDetail(projectId);
      }
    });
  }

  // --- Event Delegation: Ideas grid ---
  const ideasGrid = document.getElementById('ideas-grid');
  if (ideasGrid) {
    ideasGrid.addEventListener('click', (e) => {
      // "Creer un projet" button
      const createBtn = e.target.closest('.idea-to-proj');
      if (createBtn) {
        e.stopPropagation();
        const ideaId = createBtn.dataset.ideaId;
        if (ideaId) createProjectFromIdea(ideaId);
        return;
      }

      // Click on idea card itself -> edit modal
      const card = e.target.closest('.idea-card');
      if (card) {
        const ideaId = card.dataset.id;
        if (ideaId) openEditIdeaModal(ideaId);
      }
    });
  }

  // --- Event Delegation: Checklist in project detail ---
  const detailChecklist = document.getElementById('detail-checklist');
  if (detailChecklist) {
    detailChecklist.addEventListener('change', (e) => {
      const checkbox = e.target.closest('input[type="checkbox"]');
      if (!checkbox || !state.selectedProject) return;

      const checkItem = checkbox.closest('.check-item');
      if (!checkItem) return;

      const checklistId = checkItem.dataset.checklistId;
      const item = state.selectedProject.checklist.find(c => c.id === checklistId);
      if (item) {
        item.done = checkbox.checked;
        saveProjects();

        // Gamification: track checklist progress & play sound
        if (checkbox.checked) {
          playSound('complete');
          state._questFlags.checklistCount++;
          checkQuests();
          checkAchievements();
        }

        openProjectDetail(state.selectedProject.id);
      }
    });
  }

  // --- Event Delegation: Cascade status selects in project detail ---
  const detailCascade = document.getElementById('detail-cascade');
  if (detailCascade) {
    detailCascade.addEventListener('change', (e) => {
      const select = e.target.closest('.cascade-sel');
      if (!select || !state.selectedProject) return;

      const cascadeId = select.dataset.cascadeId;
      const item = state.selectedProject.cascade.find(c => c.id === cascadeId);
      if (item) {
        const newStatus = select.value;
        item.status = newStatus;
        updateProjectStatus(state.selectedProject.id);

        // Gamification: track cascade progress
        state._questFlags.cascadeChanged++;
        if (newStatus === 'publie') {
          state._questFlags.contentPublished = true;
        }
        checkQuests();
        checkAchievements();

        openProjectDetail(state.selectedProject.id);
        renderCurrentView();
      }
    });
  }

  // --- Event Delegation: Notes auto-save in project detail ---
  const detailNotes = document.getElementById('detail-notes');
  if (detailNotes) {
    let notesTimeout = null;
    detailNotes.addEventListener('input', () => {
      if (!state.selectedProject) return;
      clearTimeout(notesTimeout);
      notesTimeout = setTimeout(() => {
        state.selectedProject.notes = detailNotes.value;
        saveProjects();
      }, 500);
    });
  }

  // --- Script Generator: Toggle panel ---
  const btnToggleGen = document.getElementById('btn-toggle-script-gen');
  if (btnToggleGen) {
    btnToggleGen.addEventListener('click', () => {
      const panel = document.getElementById('script-gen-panel');
      if (panel) {
        const visible = panel.style.display !== 'none';
        panel.style.display = visible ? 'none' : 'block';
        if (!visible) {
          // Init format dropdown
          updatePlatformDropdown(document.getElementById('script-format')?.value || 'long');

          // Pré-sélectionner le modèle depuis les settings
          const modelSel = document.getElementById('script-model');
          if (modelSel && state.settings.openrouterDefaultModel) {
            modelSel.value = state.settings.openrouterDefaultModel;
          }
        }
      }
    });
  }

  // --- Script Generator: Format change → filter platforms ---
  const scriptFormat = document.getElementById('script-format');
  if (scriptFormat) {
    scriptFormat.addEventListener('change', (e) => {
      updatePlatformDropdown(e.target.value);
    });
  }

  // --- Script Generator: Type tabs ---
  document.querySelectorAll('.gen-type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.gen-type-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  // --- Script Generator: Run generation ---
  const btnRunGen = document.getElementById('btn-run-script-gen');
  if (btnRunGen) {
    btnRunGen.addEventListener('click', () => {
      if (!state.selectedProject) return;

      const platform = document.getElementById('script-platform')?.value;
      const model = document.getElementById('script-model')?.value;
      const genType = document.querySelector('.gen-type-tab.active')?.dataset.genType || 'script';
      if (!platform) return;

      generateScript(state.selectedProject.id, platform, model, genType);
    });
  }

  // --- Script Result: Copy ---
  const btnCopy = document.getElementById('btn-copy-script');
  if (btnCopy) {
    btnCopy.addEventListener('click', () => {
      const content = document.getElementById('script-result-content')?.textContent;
      if (content) {
        navigator.clipboard.writeText(content).then(() => {
          const span = btnCopy.querySelector('span');
          if (span) {
            span.textContent = 'Copié !';
            setTimeout(() => { span.textContent = 'Copier'; }, 1500);
          }
        });
      }
    });
  }

  // --- Script Result: Close ---
  const btnCloseResult = document.getElementById('btn-close-script-result');
  if (btnCloseResult) {
    btnCloseResult.addEventListener('click', () => {
      const resultEl = document.getElementById('script-result');
      if (resultEl) resultEl.style.display = 'none';
    });
  }

  // --- Script History: View & Delete (event delegation) ---
  const scriptHistory = document.getElementById('script-history');
  if (scriptHistory) {
    scriptHistory.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('.btn-view-script');
      if (viewBtn && state.selectedProject) {
        const scriptId = viewBtn.dataset.scriptId;
        const script = (state.selectedProject.scripts || []).find(s => s.id === scriptId);
        if (script) {
          const resultEl = document.getElementById('script-result');
          const metaEl = document.getElementById('script-result-meta');
          const contentEl = document.getElementById('script-result-content');
          if (resultEl) resultEl.style.display = 'block';
          if (metaEl) {
            const platformInfo = SCRIPT_PLATFORMS[script.platform] || {};
            metaEl.textContent = `${platformInfo.label || script.platform} · ${(script.model || '').split('/').pop()} · ${script.tokenCount || 0} tokens`;
          }
          if (contentEl) contentEl.textContent = script.content;
        }
        return;
      }

      const deleteBtn = e.target.closest('.btn-delete-script');
      if (deleteBtn && state.selectedProject) {
        const scriptId = deleteBtn.dataset.scriptId;
        if (!confirm('Supprimer ce script ?')) return;

        // Supprimer localement
        const project = state.selectedProject;
        if (project.scripts) {
          project.scripts = project.scripts.filter(s => s.id !== scriptId);
          saveProjects();
          renderScriptHistory(project);
          lucide.createIcons();
        }

        // Supprimer côté backend
        window.api.backendRequest('DELETE', `/api/v1/scripts/${project.id}/${scriptId}`);
      }
    });
  }

  // --- Thumbnail Generator ---
  const btnToggleThumb = document.getElementById('btn-toggle-thumb-gen');
  if (btnToggleThumb) {
    btnToggleThumb.addEventListener('click', () => {
      const panel = document.getElementById('thumb-gen-panel');
      if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
  }

  // Setup upload zones
  setupThumbUploadZone('thumb-ref-zone', 'thumb-ref-input', 'thumb-ref-preview', (b64) => { _thumbRefBase64 = b64; });
  setupThumbUploadZone('thumb-face-zone', 'thumb-face-input', 'thumb-face-preview', (b64) => { _thumbFaceBase64 = b64; });

  const btnRunThumb = document.getElementById('btn-run-thumb-gen');
  if (btnRunThumb) {
    btnRunThumb.addEventListener('click', () => {
      if (!state.selectedProject) return;
      generateThumbnail(state.selectedProject.id);
    });
  }

  const btnCloseThumbResult = document.getElementById('btn-close-thumb-result');
  if (btnCloseThumbResult) {
    btnCloseThumbResult.addEventListener('click', () => {
      const r = document.getElementById('thumb-result');
      if (r) r.style.display = 'none';
    });
  }

  // Thumbnail history: click to view, delete
  const thumbHistory = document.getElementById('thumb-history');
  if (thumbHistory) {
    thumbHistory.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.thumb-delete');
      if (deleteBtn && state.selectedProject) {
        e.stopPropagation();
        const thumbId = deleteBtn.dataset.deleteThumb;
        if (!confirm('Supprimer cette miniature ?')) return;
        const project = state.selectedProject;
        if (project.thumbnails) {
          project.thumbnails = project.thumbnails.filter(t => t.id !== thumbId);
          saveProjects();
          renderThumbnailHistory(project);
          lucide.createIcons();
        }
        window.api.backendRequest('DELETE', `/api/v1/thumbnails/${project.id}/${thumbId}`);
        return;
      }

      const item = e.target.closest('.thumb-history-item');
      if (item && state.selectedProject) {
        const thumbId = item.dataset.thumbId;
        const thumb = (state.selectedProject.thumbnails || []).find(t => t.id === thumbId);
        if (thumb) {
          const result = document.getElementById('thumb-result');
          const img = document.getElementById('thumb-result-img');
          const meta = document.getElementById('thumb-result-meta');
          const dlBtn = document.getElementById('btn-download-thumb');
          if (result) result.style.display = 'block';
          if (img) img.src = thumb.url;
          if (meta) meta.textContent = `${thumb.modelLabel} — ${new Date(thumb.createdAt).toLocaleString('fr')}`;
          if (dlBtn) dlBtn.href = thumb.url;
        }
      }
    });
  }

  // --- YouTube Thumbnail Extractor ---
  const btnYtExtract = document.getElementById('btn-yt-extract');
  if (btnYtExtract) {
    btnYtExtract.addEventListener('click', extractYouTubeThumbnail);
  }
  const ytUrlInput = document.getElementById('yt-thumb-url');
  if (ytUrlInput) {
    ytUrlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') extractYouTubeThumbnail();
    });
  }
  const btnYtUseRef = document.getElementById('btn-yt-use-as-ref');
  if (btnYtUseRef) {
    btnYtUseRef.addEventListener('click', useYtThumbAsReference);
  }

  // --- Thumbnail Studio (page dédiée) ---
  setupThumbUploadZone('studio-ref-zone', 'studio-ref-input', 'studio-ref-preview', (b64) => { _studioRefBase64 = b64; });
  setupThumbUploadZone('studio-face-zone', 'studio-face-input', 'studio-face-preview', (b64) => { _studioFaceBase64 = b64; });

  const btnStudioGen = document.getElementById('btn-studio-generate');
  if (btnStudioGen) {
    btnStudioGen.addEventListener('click', generateStudioThumbnail);
  }

  const btnStudioRegenerate = document.getElementById('btn-studio-regenerate');
  if (btnStudioRegenerate) {
    btnStudioRegenerate.addEventListener('click', generateStudioThumbnail);
  }

  const btnStudioCopyPrompt = document.getElementById('btn-studio-copy-prompt');
  if (btnStudioCopyPrompt) {
    btnStudioCopyPrompt.addEventListener('click', () => {
      const prompt = document.getElementById('studio-thumb-prompt')?.value;
      if (prompt) {
        navigator.clipboard.writeText(prompt).then(() => {
          const span = btnStudioCopyPrompt.querySelector('span');
          if (span) { span.textContent = 'Copié !'; setTimeout(() => { span.textContent = 'Copier le prompt'; }, 1500); }
        });
      }
    });
  }

  // Gallery click: view full + delete
  const gallery = document.getElementById('studio-thumb-gallery');
  if (gallery) {
    gallery.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('[data-gallery-delete]');
      if (deleteBtn) {
        e.stopPropagation();
        const thumbId = deleteBtn.dataset.galleryDelete;
        if (!confirm('Supprimer cette miniature ?')) return;

        // Supprimer du studio
        if (state.studioThumbnails) {
          const thumb = state.studioThumbnails.find(t => t.id === thumbId);
          state.studioThumbnails = state.studioThumbnails.filter(t => t.id !== thumbId);
          window.api.save('studioThumbnails', state.studioThumbnails);

          // Aussi du projet si lié
          if (thumb?.projectId) {
            const project = state.projects.find(p => p.id === thumb.projectId);
            if (project && project.thumbnails) {
              project.thumbnails = project.thumbnails.filter(t => t.id !== thumbId);
              saveProjects();
            }
            window.api.backendRequest('DELETE', `/api/v1/thumbnails/${thumb.projectId}/${thumbId}`);
          }
        }
        renderStudioGallery();
        lucide.createIcons();
        return;
      }

      const card = e.target.closest('.thumb-gallery-card');
      if (card) {
        const url = card.dataset.thumbUrl;
        const prompt = card.dataset.prompt;
        // Afficher dans le résultat studio
        const result = document.getElementById('studio-thumb-result');
        const img = document.getElementById('studio-thumb-img');
        const dlBtn = document.getElementById('btn-studio-download');
        const empty = document.getElementById('studio-thumb-empty');
        if (empty) empty.style.display = 'none';
        if (result) result.style.display = 'block';
        if (img) img.src = url;
        if (dlBtn) dlBtn.href = url;
        // Remplir le prompt
        const promptEl = document.getElementById('studio-thumb-prompt');
        if (promptEl && prompt) promptEl.value = prompt;
      }
    });
  }

  // --- Prompt accordions (Settings) ---
  document.querySelectorAll('.prompt-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('open');
      const textarea = btn.nextElementSibling;
      if (textarea) textarea.classList.toggle('prompt-collapsed');
    });
  });

  // --- Reset prompts to defaults ---
  const btnResetPrompts = document.getElementById('btn-reset-prompts');
  if (btnResetPrompts) {
    btnResetPrompts.addEventListener('click', () => {
      const promptKeys = ['system', 'youtube_long', 'youtube_short', 'tiktok', 'instagram_reel', 'facebook_short', 'desc_youtube_long', 'desc_youtube_short', 'desc_tiktok', 'desc_instagram_reel', 'desc_facebook_short'];
      promptKeys.forEach(key => {
        const el = document.getElementById(`settings-prompt-${key}`);
        if (el) el.value = DEFAULT_PROMPTS[key] || '';
      });
    });
  }

  // --- Tasks / Kanban ---
  const btnNewTask = document.getElementById('btn-new-task');
  if (btnNewTask) btnNewTask.addEventListener('click', () => {
    // Populate project dropdown
    const sel = document.getElementById('input-task-project');
    if (sel) sel.innerHTML = '<option value="">-- Aucun --</option>' + state.projects.map(p => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join('');
    openModal('modal-new-task');
  });

  const btnCreateTask = document.getElementById('btn-create-task');
  if (btnCreateTask) btnCreateTask.addEventListener('click', createTask);

  const btnCancelTask = document.getElementById('btn-cancel-task');
  if (btnCancelTask) btnCancelTask.addEventListener('click', () => closeModal('modal-new-task'));

  const btnTaskAnalytics = document.getElementById('btn-task-analytics');
  if (btnTaskAnalytics) btnTaskAnalytics.addEventListener('click', () => { openModal('modal-task-analytics'); renderTaskAnalytics(); });

  // Kanban board event delegation
  const kanban = document.getElementById('kanban-board');
  if (kanban) {
    kanban.addEventListener('click', (e) => {
      const timerBtn = e.target.closest('.btn-task-timer');
      if (timerBtn) {
        e.stopPropagation();
        const tid = timerBtn.dataset.taskId;
        if (state.activeTimer.taskId === tid && state.activeTimer.isRunning) pauseTimer();
        else if (state.activeTimer.taskId === tid && !state.activeTimer.isRunning) resumeTimer();
        else startTimer(tid);
        return;
      }
      const delBtn = e.target.closest('.btn-task-delete');
      if (delBtn) { e.stopPropagation(); deleteTask(delBtn.dataset.taskId); return; }

      // Click on task card -> open inline edit
      const card = e.target.closest('.task-card');
      if (card) { openTaskEdit(card.dataset.taskId); return; }
    });

    // Inline input: event delegation via keydown on kanban board
    kanban.addEventListener('keydown', (e) => {
      const input = e.target.closest('.kanban-inline-input');
      if (!input || e.key !== 'Enter') return;
      e.preventDefault();
      const title = input.value.trim();
      if (!title) return;
      const status = input.dataset.addStatus || 'a_faire';
      const task = {
        id: generateId(),
        title,
        description: '',
        status,
        priority: 'moyenne',
        dueDate: null,
        projectId: null,
        totalFocusTime: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedAt: null
      };
      state.tasks.push(task);
      saveTasks();
      input.value = '';
      renderKanbanBoard();
      // Re-focus the input in the same column
      const newInput = kanban.querySelector(`.kanban-inline-input[data-add-status="${status}"]`);
      if (newInput) newInput.focus();
    });
  }

  // Timer controls
  const btnTimerPlay = document.getElementById('btn-timer-play');
  if (btnTimerPlay) btnTimerPlay.addEventListener('click', () => {
    if (state.activeTimer.taskId) resumeTimer();
  });

  const btnTimerPause = document.getElementById('btn-timer-pause');
  if (btnTimerPause) btnTimerPause.addEventListener('click', pauseTimer);

  const btnTimerStop = document.getElementById('btn-timer-stop');
  if (btnTimerStop) btnTimerStop.addEventListener('click', stopTimer);

  // --- Timer Page ---
  const btnTimerPageStart = document.getElementById('btn-timer-page-start');
  if (btnTimerPageStart) btnTimerPageStart.addEventListener('click', startTimerFromPage);

  const btnTimerPagePause = document.getElementById('btn-timer-page-pause');
  if (btnTimerPagePause) btnTimerPagePause.addEventListener('click', pauseTimerFromPage);

  const btnTimerPageStop = document.getElementById('btn-timer-page-stop');
  if (btnTimerPageStop) btnTimerPageStop.addEventListener('click', stopTimerFromPage);

  const btnTimerMinus = document.getElementById('btn-timer-minus');
  if (btnTimerMinus) btnTimerMinus.addEventListener('click', () => {
    const cur = Math.round(state.pomodoroSettings.focusDuration / 60);
    if (cur > 5) setTimerDuration(cur - 5);
  });

  const btnTimerPlus = document.getElementById('btn-timer-plus');
  if (btnTimerPlus) btnTimerPlus.addEventListener('click', () => {
    const cur = Math.round(state.pomodoroSettings.focusDuration / 60);
    if (cur < 120) setTimerDuration(cur + 5);
  });

  document.querySelectorAll('.timer-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      setTimerDuration(parseInt(btn.dataset.minutes));
    });
  });

  const btnTimerHistory = document.getElementById('btn-timer-history');
  if (btnTimerHistory) btnTimerHistory.addEventListener('click', () => { openModal('modal-task-analytics'); renderTaskAnalytics(); });

  // --- Modal backdrops & close buttons ---
  setupModalBackdrops();
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

async function fetchBackendCollection(name) {
  try {
    const res = await window.api.backendRequest('GET', `/api/v1/${name}`);
    if (res && res.ok && res.data && res.data.success) {
      return res.data.data;
    }
  } catch (e) {
    console.warn(`[Tribal Flow] Backend ${name} indisponible:`, e.message);
  }
  return null;
}

async function init() {
  try {
    // 1. Charger les données locales (fallback rapide)
    const localData = await window.api.ready();

    // 2. Tenter de charger depuis le backend en temps réel
    const [beSettings, beProjects, beIdeas, beCalendar, beStats, beProfile, beQuests] = await Promise.allSettled([
      fetchBackendCollection('settings'),
      fetchBackendCollection('projects'),
      fetchBackendCollection('ideas'),
      fetchBackendCollection('calendar'),
      fetchBackendCollection('stats'),
      fetchBackendCollection('profile'),
      fetchBackendCollection('quests')
    ]);

    // Helper : prend le backend si dispo, sinon le local
    const pick = (beResult, localKey) => {
      const beVal = beResult.status === 'fulfilled' ? beResult.value : null;
      return beVal != null ? beVal : (localData && localData[localKey]) || null;
    };

    // --- Settings ---
    const settingsData = pick(beSettings, 'settings');
    if (settingsData && typeof settingsData === 'object') {
      state.settings = {
        ...state.settings,
        ...settingsData,
        goals: { ...state.settings.goals, ...(settingsData.goals || {}) }
      };
      if (settingsData.soundEnabled !== undefined) state.soundEnabled = settingsData.soundEnabled;
      if (settingsData.notifEnabled !== undefined) state.notifEnabled = settingsData.notifEnabled;
      if (settingsData.reminderTime !== undefined) state.reminderTime = settingsData.reminderTime;
    }

    // --- Projects ---
    const projectsData = pick(beProjects, 'projects');
    if (projectsData && Array.isArray(projectsData)) {
      state.projects = projectsData;
    }

    // --- Ideas (PAS de seeding, si vide = vide) ---
    const ideasData = pick(beIdeas, 'ideas');
    if (ideasData && Array.isArray(ideasData)) {
      state.ideas = ideasData;
    }

    // --- Calendar ---
    const calendarData = pick(beCalendar, 'calendar');
    if (calendarData && typeof calendarData === 'object') {
      state.calendar = calendarData;
    }

    // --- Stats ---
    const statsData = pick(beStats, 'stats');
    if (statsData && typeof statsData === 'object') {
      state.stats = { ...state.stats, ...statsData };
    }

    // --- Profile ---
    const profileData = pick(beProfile, 'profile');
    if (profileData && typeof profileData === 'object') {
      state.profile = {
        xp: profileData.xp || 0,
        level: profileData.level || 1,
        streak: profileData.streak || 0,
        lastActiveDate: profileData.lastActiveDate || null,
        achievements: profileData.achievements || []
      };
    }

    // --- Quests ---
    const questsData = pick(beQuests, 'quests');
    if (questsData && typeof questsData === 'object') {
      state.quests = {
        date: questsData.date || null,
        items: questsData.items || [],
        allCompleted: questsData.allCompleted || false
      };
    }

    // --- Studio Thumbnails (local only) ---
    if (localData?.studioThumbnails && Array.isArray(localData.studioThumbnails)) {
      state.studioThumbnails = localData.studioThumbnails;
    }

    // --- Tasks ---
    const tasksLocal = localData?.tasks;
    if (tasksLocal && Array.isArray(tasksLocal)) state.tasks = tasksLocal;
    try {
      const beTasks = await fetchBackendCollection('tasks');
      if (beTasks && Array.isArray(beTasks) && beTasks.length > 0) state.tasks = beTasks;
    } catch {}

    // --- Timer Sessions ---
    const sessionsLocal = localData?.timerSessions;
    if (sessionsLocal && Array.isArray(sessionsLocal)) state.timerSessions = sessionsLocal;
    try {
      const beSessions = await fetchBackendCollection('tasks/timer-sessions');
      if (beSessions && Array.isArray(beSessions) && beSessions.length > 0) state.timerSessions = beSessions;
    } catch {}

    // Update streak tracking (check last active date)
    updateStreakTracking();

    // Generate daily quests if needed (new day)
    generateDailyQuests();

    // Apply saved theme
    applyTheme(state.settings.theme || '');

    // Update avatar display
    updateAvatarDisplay();

    // Setup all event listeners
    setupEventListeners();

    // Render initial view (also renders gamification via renderDashboard)
    navigateTo('dashboard');

    // Initial XP display update
    updateXPDisplay();
    updateStreakDisplay();
    renderQuests();

    // Setup reminder check interval
    setInterval(() => {
      if (!state.notifEnabled) return;
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (timeStr === state.reminderTime) {
        const pending = state.quests.items ? state.quests.items.filter(q => !q.completed).length : 0;
        if (pending > 0) {
          window.api.notify('Tribal Flow', `${pending} quete(s) en attente. Streak: ${state.profile.streak} jours.`);
        }
      }
    }, 60000);

  } catch (err) {
    console.error('[Tribal Flow] Erreur d\'initialisation :', err);

    // Fallback minimal sans données hardcodées
    state.profile = { xp: 0, level: 1, streak: 0, lastActiveDate: null, achievements: [] };
    state.quests = { date: null, items: [], allCompleted: false };
    resetQuestFlags();
    updateStreakTracking();
    generateDailyQuests();
    setupEventListeners();
    navigateTo('dashboard');
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', init);
