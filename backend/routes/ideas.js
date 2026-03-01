/**
 * Routes — Idées
 * CRUD complet avec filtrage avancé
 */

const { Router } = require('express');
const { createError } = require('../middleware/errorHandler');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Lister toutes les idées
   * Query params : ?pillar=education&potential=tres_fort&unused=true&search=keyword
   */
  router.get('/', async (req, res, next) => {
    try {
      const filters = {
        pillar: req.query.pillar,
        potential: req.query.potential,
        unused: req.query.unused,
        search: req.query.search
      };
      const ideas = await dataService.getIdeas(filters);
      res.json({ success: true, data: ideas, count: ideas.length });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /:id — Récupérer une idée par son ID
   */
  router.get('/:id', async (req, res, next) => {
    try {
      const idea = await dataService.getIdea(req.params.id);
      if (!idea) {
        throw createError('Idée introuvable', 404);
      }
      res.json({ success: true, data: idea });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Remplacer toutes les idées (sync bulk)
   * Body : tableau d'idées
   */
  router.put('/', async (req, res, next) => {
    try {
      if (!Array.isArray(req.body)) {
        throw createError('Un tableau d\'idées est requis', 400);
      }
      await dataService.save('ideas', req.body);
      broadcast('ideas', req.body);
      res.json({ success: true, data: req.body, count: req.body.length });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST / — Créer une nouvelle idée
   * Body : { title, pillar, format, potential, category }
   */
  router.post('/', async (req, res, next) => {
    try {
      const { title, pillar, format, potential, category } = req.body;

      if (!title || title.trim().length === 0) {
        throw createError('Le titre de l\'idée est requis', 400);
      }

      const idea = await dataService.createIdea({
        title: title.trim(),
        pillar,
        format,
        potential,
        category
      });

      broadcast('ideas', await dataService.getIdeas());
      res.status(201).json({ success: true, data: idea });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /:id — Mettre à jour une idée
   */
  router.put('/:id', async (req, res, next) => {
    try {
      const idea = await dataService.updateIdea(req.params.id, req.body);
      if (!idea) {
        throw createError('Idée introuvable', 404);
      }
      broadcast('ideas', await dataService.getIdeas());
      res.json({ success: true, data: idea });
    } catch (err) {
      next(err);
    }
  });

  /**
   * DELETE /:id — Supprimer une idée
   */
  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await dataService.deleteIdea(req.params.id);
      if (!deleted) {
        throw createError('Idée introuvable', 404);
      }
      broadcast('ideas', await dataService.getIdeas());
      res.json({ success: true, message: 'Idée supprimée' });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
