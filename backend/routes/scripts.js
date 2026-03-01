/**
 * Routes Scripts IA — Tribal Flow API
 * Génération automatique de scripts vidéo via OpenRouter API
 */

const { Router } = require('express');
const https = require('https');
const crypto = require('crypto');
const config = require('../config');

// ---------------------------------------------------------------------------
// System prompt commun
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `Tu es un scriptwriter professionnel spécialisé dans le contenu tech, IA et entrepreneuriat en Afrique francophone.
Tu travailles pour Tribal Enterprises (Abidjan, Côte d'Ivoire), une entreprise dirigée par Joseph Kakou qui crée du contenu éducatif sur la technologie, l'intelligence artificielle et le business digital.

Règles strictes :
- Écris TOUJOURS en français
- Adapte ton langage au contexte africain francophone (expressions naturelles, références locales pertinentes)
- Inclus des exemples concrets et applicables
- Privilégie un ton authentique, ni trop formel ni trop familier
- Structure clairement le script avec des indications de mise en scène [VISUEL], [VOIX OFF], [TEXTE ÉCRAN]
- Indique les timecodes estimés entre parenthèses
- Le script doit être prêt à tourner tel quel`;

// ---------------------------------------------------------------------------
// Prompt templates par plateforme
// ---------------------------------------------------------------------------

const PROMPT_TEMPLATES = {
  youtube_long: {
    format: 'long',
    label: 'YouTube Long',
    prompt: `Génère un script complet pour une vidéo YouTube longue (15-25 minutes).

Structure obligatoire :
1. **HOOK** (0:00-0:30) — Accroche percutante qui crée de la curiosité. Pose un problème ou révèle un résultat surprenant.
2. **INTRO** (0:30-1:30) — Présentation du sujet, promesse de valeur, rappel de s'abonner.
3. **CHAPITRE 1** (1:30-6:00) — Premier point majeur avec exemples concrets.
4. **CHAPITRE 2** (6:00-11:00) — Deuxième point majeur, démonstrations ou tutoriel.
5. **CHAPITRE 3** (11:00-16:00) — Troisième point, cas pratiques ou comparaisons.
6. **CHAPITRE 4** (16:00-20:00) — Point avancé, astuces pro, ou vision futur.
7. **CONCLUSION + CTA** (20:00-22:00) — Résumé, call-to-action fort (like, abonnement, commentaire), teaser prochaine vidéo.

Optimisations YouTube :
- Propose 3 titres SEO optimisés (avec mots-clés recherchés)
- Propose une description YouTube (2-3 paragraphes + hashtags)
- Suggère 5 chapitres YouTube avec timecodes
- Le hook doit maximiser la rétention dans les 30 premières secondes`
  },

  youtube_short: {
    format: 'short',
    label: 'YouTube Shorts',
    prompt: `Génère un script pour un YouTube Short (< 60 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK** (0:00-0:02) — Accroche IMMÉDIATE dès la première seconde. Question choc, affirmation surprenante ou visuel fort.
2. **CONTENU** (0:02-0:45) — Développement rapide, un seul point fort, rythme soutenu.
3. **PAYOFF** (0:45-0:58) — Chute, révélation ou résultat. Doit donner envie de revoir.

Optimisations Shorts :
- Rythme : une nouvelle info toutes les 5-8 secondes
- Texte écran obligatoire pour chaque point clé
- Format pensé pour le replay (loop-friendly)
- Pas d'intro longue, pas de "salut c'est Joseph"
- CTA discret en fin ("Follow pour plus")`
  },

  tiktok: {
    format: 'short',
    label: 'TikTok',
    prompt: `Génère un script pour TikTok (15-60 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK** (0:00-0:03) — Pattern interrupt. Commence par "POV:", "Ce truc que personne ne te dit sur...", ou un mouvement/son qui arrête le scroll.
2. **STORY** (0:03-0:40) — Storytelling rapide ou démonstration. Ton décontracté et authentique.
3. **TWIST/CTA** (0:40-0:55) — Chute inattendue ou call-to-action engageant.

Optimisations TikTok :
- Ton conversationnel, comme si tu parlais à un ami
- Intègre les trends actuelles (sons, formats populaires)
- Privilégie le storytelling personnel
- Texte overlay pour chaque point clé
- Loop-friendly : la fin doit donner envie de revoir le début
- Suggère 5 hashtags pertinents
- Indique un son/musique tendance suggéré`
  },

  instagram_reel: {
    format: 'short',
    label: 'Instagram Reels',
    prompt: `Génère un script pour un Instagram Reel (30-90 secondes, format vertical 9:16).

Structure obligatoire :
1. **HOOK VISUEL** (0:00-0:03) — Accroche esthétique. Mouvement de caméra, transition, ou texte animé qui capte l'attention.
2. **VALEUR** (0:03-0:60) — Contenu éducatif ou inspirant. Chaque point accompagné de texte écran stylé.
3. **CTA** (0:60-0:85) — Engagement (sauvegarde, partage, commentaire).

Optimisations Instagram :
- Esthétique premium : chaque frame doit être "screenshot-worthy"
- Texte écran travaillé (police, couleurs, animations suggérées)
- Propose un design de cover frame (première image du reel)
- Transitions soignées entre chaque point
- Caption Instagram complète (texte + emojis + hashtags + CTA)
- Optimisé pour les sauvegardes (contenu "à garder")`
  },

  facebook_short: {
    format: 'short',
    label: 'Facebook Short',
    prompt: `Génère un script pour une vidéo courte Facebook (30-90 secondes).

Structure obligatoire :
1. **HOOK MUET** (0:00-0:05) — Accroche qui fonctionne SANS son (auto-play muet). Texte grand format + visuel impactant.
2. **DÉVELOPPEMENT** (0:05-0:60) — Contenu clair avec sous-titres intégrés à chaque seconde.
3. **CTA SOCIAL** (0:60-0:85) — Incite au partage et aux commentaires.

Optimisations Facebook :
- SOUS-TITRES OBLIGATOIRES (85% des vidéos Facebook sont vues sans son)
- Texte lisible même en petit format (fil d'actualité mobile)
- Contenu optimisé pour le partage (émotionnel, utile, ou surprenant)
- Format "problème → solution" qui donne envie de tagger quelqu'un
- Propose un texte de publication Facebook (accroche + question ouverte)
- Pensé pour l'algorithme Facebook : engagement rapide = portée organique`
  }
};

// ---------------------------------------------------------------------------
// Prompt templates DESCRIPTIONS par plateforme
// ---------------------------------------------------------------------------

const DESCRIPTION_TEMPLATES = {
  youtube_long: {
    format: 'long',
    label: 'Description YouTube Long',
    prompt: `Génère une description complète et optimisée SEO pour une vidéo YouTube longue (15-25 min).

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
- Propose 5 tags YouTube (pas les hashtags, les tags backend)`
  },

  youtube_short: {
    format: 'short',
    label: 'Description YouTube Shorts',
    prompt: `Génère une description courte pour un YouTube Short.

Structure :
- 1-2 lignes d'accroche maximum (les Shorts affichent très peu de texte)
- 3-5 hashtags ciblés dont #Shorts
- Un CTA court ("Abonne-toi pour plus !")

Garde ça ultra-concis, le texte est secondaire sur les Shorts.`
  },

  tiktok: {
    format: 'short',
    label: 'Caption TikTok',
    prompt: `Génère une caption TikTok optimisée pour l'engagement.

Structure :
- **Hook textuel** (1 ligne) — Accroche qui complète la vidéo, pas qui la répète
- **Contexte** (1-2 lignes optionnelles)
- **CTA** — Question ouverte ou appel à l'action pour les commentaires
- **Hashtags** — 5-8 hashtags (mix trending + niche)

Règles TikTok :
- Max 2200 caractères mais viser 100-150 pour l'engagement optimal
- Le premier mot doit accrocher (pas de "Salut" ou "Bonjour")
- Emojis autorisés mais avec parcimonie`
  },

  instagram_reel: {
    format: 'short',
    label: 'Caption Instagram Reels',
    prompt: `Génère une caption Instagram Reels optimisée.

Structure :
- **Accroche** (1 ligne avant le "...plus") — Les 125 premiers caractères sont visibles
- **Corps** (2-4 lignes) — Valeur ajoutée, contexte, storytelling court
- **CTA** — "Sauvegarde ce reel", "Partage à quelqu'un qui...", "Commente [emoji]"
- **Hashtags** — 10-15 hashtags (mix volume élevé + niche + localisation)

Règles Instagram :
- Sauts de ligne avec des points invisibles entre les paragraphes
- Emojis en début de ligne pour la lisibilité
- Les 3 premiers hashtags sont les plus importants`
  },

  facebook_short: {
    format: 'short',
    label: 'Texte Facebook Short',
    prompt: `Génère un texte de publication Facebook pour accompagner une vidéo courte.

Structure :
- **Accroche** (1-2 lignes) — Question ou affirmation qui arrête le scroll
- **Corps** (2-3 lignes) — Contexte rapide, pourquoi regarder cette vidéo
- **CTA social** — Inciter au partage ("Tague quelqu'un qui...") ou au commentaire ("Tu es d'accord ?")
- **Emojis** — Utilisés stratégiquement pour la lisibilité

Règles Facebook :
- Les 3 premières lignes sont visibles avant "Voir plus"
- Favoriser le format question pour générer des commentaires
- Pas de hashtags (ou 1-2 max, Facebook ne les valorise pas)`
  }
};

// ---------------------------------------------------------------------------
// Appel OpenRouter via HTTPS natif
// ---------------------------------------------------------------------------

function callOpenRouter(apiKey, model, systemPrompt, userPrompt) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 4096,
      temperature: 0.7
    });

    const options = {
      hostname: 'openrouter.ai',
      port: 443,
      path: '/api/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://tribal-flow.app',
        'X-Title': 'Tribal Flow'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message || 'Erreur OpenRouter'));
            return;
          }
          resolve(parsed);
        } catch (e) {
          reject(new Error('Réponse OpenRouter invalide'));
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.setTimeout(120000, () => {
      req.destroy();
      reject(new Error('Timeout OpenRouter (120s)'));
    });
    req.write(payload);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * POST /generate — Génère un script ou une description via OpenRouter
   * Body: { projectId, platform, model?, genType? }
   * genType: 'script' (défaut) ou 'description'
   */
  router.post('/generate', async (req, res, next) => {
    try {
      const { projectId, platform, model, genType = 'script' } = req.body;

      if (!projectId || !platform) {
        return res.status(400).json({ success: false, error: 'projectId et platform requis' });
      }

      // Sélectionner le bon jeu de templates selon le type
      const isDescription = genType === 'description';
      const templates = isDescription ? DESCRIPTION_TEMPLATES : PROMPT_TEMPLATES;
      const template = templates[platform];
      if (!template) {
        return res.status(400).json({ success: false, error: `Plateforme inconnue : ${platform}` });
      }

      // Récupérer le projet pour le contexte
      const projects = await dataService.load('projects');
      const project = projects.find(p => p.id === projectId);
      if (!project) {
        return res.status(404).json({ success: false, error: 'Projet introuvable' });
      }

      // Résoudre la clé API (settings > config > env)
      const settings = await dataService.load('settings') || {};
      const apiKey = settings.openrouterApiKey || config.openrouterApiKey;
      if (!apiKey) {
        return res.status(400).json({ success: false, error: 'Clé API OpenRouter non configurée. Allez dans Settings pour la renseigner.' });
      }

      const selectedModel = model || settings.openrouterDefaultModel || config.openrouterDefaultModel;

      // Résoudre les prompts (custom settings > défauts hardcodés)
      const customPrompts = settings.customPrompts || {};
      const systemPrompt = customPrompts.system || SYSTEM_PROMPT;
      const promptKey = isDescription ? `desc_${platform}` : platform;
      const platformPrompt = customPrompts[promptKey] || template.prompt;

      // Construire le prompt utilisateur avec le contexte projet
      const userPrompt = `${platformPrompt}

---
CONTEXTE DU PROJET :
- Titre : ${project.title}
- Pilier de contenu : ${project.pillar}
- Notes du créateur : ${project.notes || 'Aucune note'}
---

Génère ${isDescription ? 'la description/caption complète' : 'le script complet'} maintenant.`;

      // Appel OpenRouter
      const response = await callOpenRouter(apiKey, selectedModel, systemPrompt, userPrompt);

      const content = response.choices?.[0]?.message?.content || '';
      const tokenCount = response.usage?.total_tokens || 0;

      // Sauvegarder le script/description
      const scriptData = {
        id: `scr-${crypto.randomUUID().slice(0, 12)}`,
        genType,
        format: template.format,
        platform,
        platformLabel: template.label,
        model: selectedModel,
        content,
        createdAt: new Date().toISOString(),
        tokenCount
      };

      const updatedProject = await dataService.addScript(projectId, scriptData);

      // Broadcast la mise à jour
      broadcast({ type: 'project:updated', data: updatedProject });

      res.json({ success: true, data: scriptData });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /:projectId — Liste les scripts d'un projet
   */
  router.get('/:projectId', async (req, res, next) => {
    try {
      const projects = await dataService.load('projects');
      const project = projects.find(p => p.id === req.params.projectId);
      if (!project) {
        return res.status(404).json({ success: false, error: 'Projet introuvable' });
      }

      res.json({ success: true, data: project.scripts || [] });
    } catch (err) {
      next(err);
    }
  });

  /**
   * DELETE /:projectId/:scriptId — Supprime un script
   */
  router.delete('/:projectId/:scriptId', async (req, res, next) => {
    try {
      const { projectId, scriptId } = req.params;
      const updatedProject = await dataService.deleteScript(projectId, scriptId);

      if (!updatedProject) {
        return res.status(404).json({ success: false, error: 'Projet ou script introuvable' });
      }

      broadcast({ type: 'project:updated', data: updatedProject });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /classify — Classifie automatiquement des idées par pilier via LLM
   * Body: { ideas: [{ id, title, format? }] }
   * Retourne: { classifications: [{ id, pillar, potential, category }] }
   */
  router.post('/classify', async (req, res, next) => {
    try {
      const { ideas } = req.body;

      if (!ideas || !Array.isArray(ideas) || ideas.length === 0) {
        return res.status(400).json({ success: false, error: 'Tableau "ideas" requis' });
      }

      const settings = await dataService.load('settings') || {};
      const apiKey = settings.openrouterApiKey || config.openrouterApiKey;
      if (!apiKey) {
        return res.status(400).json({ success: false, error: 'Clé API OpenRouter non configurée.' });
      }

      const model = settings.openrouterDefaultModel || config.openrouterDefaultModel;

      const ideasList = ideas.map((idea, i) => `${i + 1}. "${idea.title}"${idea.format ? ` (format: ${idea.format})` : ''}`).join('\n');

      const classifyPrompt = `Tu es un assistant qui classifie des idées de contenu vidéo pour un créateur tech/IA en Afrique francophone.

Pour chaque idée, détermine :
1. **pillar** — Le pilier de contenu parmi : education, portfolio, preuve, offres, mindset
   - education : Tutoriels, explications d'outils IA, formations, comparatifs tech
   - portfolio : Démonstrations de projets, behind-the-scenes, process créatif
   - preuve : Témoignages clients, résultats, études de cas, avant/après
   - offres : Présentation de services, pricing, promotions, lancements
   - mindset : Motivation, philosophie entrepreneuriale, leçons de vie, habitudes

2. **potential** — Le potentiel viral parmi : tres_fort, fort, moyen
   - tres_fort : Sujet tendance, fort engagement potentiel, large audience
   - fort : Bon sujet, audience ciblée intéressée
   - moyen : Sujet niche ou classique

3. **category** — Le format parmi : long, short
   - long : Sujet qui nécessite un développement détaillé (tutoriel, comparatif approfondi)
   - short : Sujet adapté au format court (astuce rapide, réaction, tendance)

Voici les idées à classifier :
${ideasList}

Réponds UNIQUEMENT en JSON valide, un tableau avec pour chaque idée :
[{"id": 1, "pillar": "...", "potential": "...", "category": "..."}]

Pas de texte avant ou après le JSON.`;

      const response = await callOpenRouter(apiKey, model, 'Tu es un classificateur de contenu. Réponds uniquement en JSON.', classifyPrompt);

      const rawContent = response.choices?.[0]?.message?.content || '';

      // Extraire le JSON de la réponse (peut être entouré de ```json ... ```)
      let jsonStr = rawContent;
      const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) jsonStr = jsonMatch[0];

      let classifications;
      try {
        classifications = JSON.parse(jsonStr);
      } catch (e) {
        return res.status(500).json({ success: false, error: 'Réponse IA non parseable', raw: rawContent });
      }

      // Mapper les résultats aux IDs originaux
      const validPillars = ['education', 'portfolio', 'preuve', 'offres', 'mindset'];
      const validPotentials = ['tres_fort', 'fort', 'moyen'];
      const validCategories = ['long', 'short'];

      const result = classifications.map((c, i) => {
        const originalIdea = ideas[c.id ? c.id - 1 : i];
        return {
          id: originalIdea?.id || null,
          pillar: validPillars.includes(c.pillar) ? c.pillar : 'education',
          potential: validPotentials.includes(c.potential) ? c.potential : 'moyen',
          category: validCategories.includes(c.category) ? c.category : 'long'
        };
      });

      res.json({ success: true, data: result, tokenCount: response.usage?.total_tokens || 0 });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /suggest — Analyse les performances et suggère de nouvelles idées via LLM
   * Body: { performanceData, existingIdeas, pillars }
   */
  router.post('/suggest', async (req, res, next) => {
    try {
      const { performanceData, existingIdeas, pillars } = req.body;

      const settings = await dataService.load('settings') || {};
      const apiKey = settings.openrouterApiKey || config.openrouterApiKey;
      if (!apiKey) {
        return res.status(400).json({ success: false, error: 'Clé API OpenRouter non configurée.' });
      }

      const model = settings.openrouterDefaultModel || config.openrouterDefaultModel;

      // Construire le résumé des performances
      let perfSummary = 'Aucune donnée de performance disponible.';
      if (performanceData && performanceData.length > 0) {
        const sorted = [...performanceData].sort((a, b) => b.engagement - a.engagement);
        const topPerformers = sorted.slice(0, 10);
        const pillarStats = {};
        performanceData.forEach(p => {
          if (!pillarStats[p.pillar]) pillarStats[p.pillar] = { count: 0, totalViews: 0, totalEngagement: 0 };
          pillarStats[p.pillar].count++;
          pillarStats[p.pillar].totalViews += (p.metrics.views || 0);
          pillarStats[p.pillar].totalEngagement += p.engagement;
        });

        perfSummary = `DONNÉES DE PERFORMANCE :

Top contenus par engagement :
${topPerformers.map((p, i) => `${i + 1}. "${p.projectTitle}" (${p.contentLabel}, ${p.platform}) — ${p.metrics.views || 0} vues, ${p.metrics.likes || 0} likes, ${p.metrics.comments || 0} commentaires, ${p.metrics.shares || 0} partages (taux: ${p.engagementRate}%)`).join('\n')}

Performance par pilier :
${Object.entries(pillarStats).map(([pillar, stats]) => `- ${pillar} : ${stats.count} contenus, ${stats.totalViews} vues totales, ${stats.totalEngagement} engagements`).join('\n')}`;
      }

      const existingList = existingIdeas && existingIdeas.length > 0
        ? `\n\nIDÉES EXISTANTES (à ne PAS répéter) :\n${existingIdeas.slice(0, 50).map(t => `- ${t}`).join('\n')}`
        : '';

      const suggestPrompt = `Tu es un stratège de contenu spécialisé en tech/IA pour l'Afrique francophone.

${perfSummary}
${existingList}

Analyse les performances ci-dessus et génère 10 nouvelles idées de contenu.

Règles :
- Priorise les piliers et formats qui performent le mieux
- Propose des sujets complémentaires aux contenus à fort engagement
- Double down sur ce qui marche (même pilier, même angle, déclinaison)
- Inclus aussi 2-3 idées exploratoires sur des piliers moins représentés
- Ne répète AUCUNE idée existante
- Chaque idée doit avoir un titre accrocheur et spécifique

Réponds UNIQUEMENT en JSON valide :
[{"title": "...", "pillar": "education|portfolio|preuve|offres|mindset", "format": "Tutoriel|Comparatif|...", "potential": "tres_fort|fort|moyen", "category": "long|short", "reasoning": "Pourquoi cette idée (1 phrase)"}]`;

      const response = await callOpenRouter(apiKey, model, SYSTEM_PROMPT, suggestPrompt);
      const rawContent = response.choices?.[0]?.message?.content || '';

      let jsonStr = rawContent;
      const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) jsonStr = jsonMatch[0];

      let suggestions;
      try {
        suggestions = JSON.parse(jsonStr);
      } catch (e) {
        return res.status(500).json({ success: false, error: 'Réponse IA non parseable', raw: rawContent });
      }

      res.json({ success: true, data: suggestions, tokenCount: response.usage?.total_tokens || 0 });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
