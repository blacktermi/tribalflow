// Banque d'idées initiales — 30 idées pré-remplies
// Piliers : education, portfolio, preuve, offres, mindset

const DEFAULT_IDEAS = [
  // === EDUCATION / IA (12 idées — cible ~40%) ===
  {
    id: 'idea-001',
    title: 'Vibe Coding Battle : Claude vs GPT vs Gemini',
    pillar: 'education',
    format: 'Comparatif fun',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-002',
    title: 'Je crée une app complète en 1h avec l\'IA',
    pillar: 'education',
    format: 'Challenge chrono',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-003',
    title: 'MCP Explained : connecter Claude à tes vrais outils',
    pillar: 'education',
    format: 'Tutoriel technique',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-004',
    title: '5 outils IA que j\'utilise tous les jours dans mon business',
    pillar: 'education',
    format: 'Liste pratique',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-005',
    title: 'Automatiser son business avec des agents IA',
    pillar: 'education',
    format: 'Tutoriel avancé',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-006',
    title: 'React vs Vanilla JS : quand utiliser quoi ?',
    pillar: 'education',
    format: 'Débat tech',
    potential: 'moyen',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-007',
    title: 'Créer un bot WhatsApp Business en 30 min',
    pillar: 'education',
    format: 'Tutoriel pas à pas',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-008',
    title: 'Mon setup développeur 2026 (matériel + logiciels)',
    pillar: 'education',
    format: 'Setup tour',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-009',
    title: 'Electron en 2026 : toujours pertinent ?',
    pillar: 'education',
    format: 'Analyse',
    potential: 'moyen',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-010',
    title: 'Claude Code : le terminal qui code pour toi',
    pillar: 'education',
    format: 'Review / démo',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-011',
    title: 'Comment j\'ai remplacé 5 SaaS par du code maison',
    pillar: 'education',
    format: 'Storytelling tech',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-012',
    title: 'Fal.ai : générer des images pro pour ton business',
    pillar: 'education',
    format: 'Tutoriel créatif',
    potential: 'fort',
    used: false,
    category: 'long'
  },

  // === PORTFOLIO / DÉMONSTRATIONS (6 idées — cible ~20%) ===
  {
    id: 'idea-013',
    title: 'Je build Tribal Ops en live (gestion multi-boutiques)',
    pillar: 'portfolio',
    format: 'Build in public',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-014',
    title: 'Tour de mon app Tribal Studio (générateur d\'images IA)',
    pillar: 'portfolio',
    format: 'Product demo',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-015',
    title: 'Comment j\'ai designé le branding de 4 marques',
    pillar: 'portfolio',
    format: 'Case study visuel',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-016',
    title: 'Avant/Après : refonte site client avec IA',
    pillar: 'portfolio',
    format: 'Transformation',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-017',
    title: 'Mon dashboard analytics fait maison (live coding)',
    pillar: 'portfolio',
    format: 'Live coding',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-018',
    title: 'WhatsApp Manager : l\'app que j\'utilise chaque jour',
    pillar: 'portfolio',
    format: 'Product showcase',
    potential: 'fort',
    used: false,
    category: 'long'
  },

  // === PREUVE SOCIALE / RÉSULTATS (4 idées — cible ~15%) ===
  {
    id: 'idea-019',
    title: 'Bilan du mois : revenus, clients, leçons',
    pillar: 'preuve',
    format: 'Monthly report',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-020',
    title: 'Un client m\'a demandé ça… voici le résultat',
    pillar: 'preuve',
    format: 'Client story',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-021',
    title: 'De Casablanca à Abidjan : mon parcours entrepreneurial',
    pillar: 'preuve',
    format: 'Storytelling perso',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-022',
    title: 'Les erreurs qui m\'ont coûté cher en business',
    pillar: 'preuve',
    format: 'Leçons apprises',
    potential: 'fort',
    used: false,
    category: 'long'
  },

  // === OFFRES / SERVICES (4 idées — cible ~15%) ===
  {
    id: 'idea-023',
    title: 'Pourquoi ton business a besoin d\'un site en 2026',
    pillar: 'offres',
    format: 'Argumentaire',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-024',
    title: 'Je crée ton identité visuelle en direct',
    pillar: 'offres',
    format: 'Live design',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-025',
    title: 'Pack digital Tribal Agency : ce qu\'on propose',
    pillar: 'offres',
    format: 'Présentation service',
    potential: 'moyen',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-026',
    title: 'Comment l\'IA peut booster la com\' de ton entreprise',
    pillar: 'offres',
    format: 'Éducatif commercial',
    potential: 'fort',
    used: false,
    category: 'long'
  },

  // === MINDSET / PERSONNEL (4 idées — cible ~10%) ===
  {
    id: 'idea-027',
    title: 'Ma routine de productivité (dev + sport + contenu)',
    pillar: 'mindset',
    format: 'Day in the life',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-028',
    title: 'Entreprendre en Afrique avec la tech : réalité terrain',
    pillar: 'mindset',
    format: 'Réflexion',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-029',
    title: 'Pourquoi je code encore alors que l\'IA peut le faire',
    pillar: 'mindset',
    format: 'Opinion / débat',
    potential: 'fort',
    used: false,
    category: 'long'
  },
  {
    id: 'idea-030',
    title: 'Gérer un business à deux : avec mon associé Souka',
    pillar: 'mindset',
    format: 'Interview / duo',
    potential: 'tres_fort',
    used: false,
    category: 'long'
  }
];

// Répartition cible des piliers (%)
const PILLAR_TARGETS = {
  education: 40,
  portfolio: 20,
  preuve: 15,
  offres: 15,
  mindset: 10
};

const PILLAR_LABELS = {
  education: 'Éducation / IA',
  portfolio: 'Portfolio',
  preuve: 'Preuve Sociale',
  offres: 'Offres & Services',
  mindset: 'Mindset'
};

const PILLAR_COLORS = {
  education: '#3B82F6',
  portfolio: '#8B5CF6',
  preuve: '#10B981',
  offres: '#F59E0B',
  mindset: '#EF4444'
};

const PLATFORM_COLORS = {
  youtube: '#FF0000',
  instagram: '#E1306C',
  tiktok: '#69C9D0',
  facebook: '#1877F2',
  x: '#000000',
  threads: '#000000',
  multi: '#A855F7'
};

const CASCADE_TEMPLATE = [
  { type: 'youtube_long', label: 'Vidéo YouTube (15-25 min)', platform: 'youtube' },
  { type: 'short_1', label: 'Short #1 — Moment fort', platform: 'multi' },
  { type: 'short_2', label: 'Short #2 — Tip / Astuce', platform: 'multi' },
  { type: 'carrousel', label: 'Carrousel éducatif', platform: 'instagram' },
  { type: 'post_fb', label: 'Post long texte', platform: 'facebook' },
  { type: 'post_x', label: 'Post X (Tweet)', platform: 'x' },
  { type: 'thread_x', label: 'Thread X', platform: 'x' },
  { type: 'post_threads', label: 'Post Threads', platform: 'threads' },
  { type: 'story_teaser', label: 'Story teaser', platform: 'instagram' },
  { type: 'story_bts', label: 'Story BTS', platform: 'instagram' }
];

const STATUS_LABELS = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  pret: 'Prêt',
  publie: 'Publié'
};

const STATUS_COLORS = {
  a_faire: '#6B7280',
  en_cours: '#F59E0B',
  pret: '#3B82F6',
  publie: '#10B981'
};

const POTENTIAL_LABELS = {
  tres_fort: 'Très fort',
  fort: 'Fort',
  moyen: 'Moyen'
};
