/**
 * Routes — Projets
 * CRUD complet + gestion cascade et checklist
 */

const { Router } = require('express');
const { createError } = require('../middleware/errorHandler');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Lister tous les projets
   * Query params optionnels : ?status=en_cours&pillar=education
   */
  router.get('/', async (req, res, next) => {
    try {
      const filters = {
        status: req.query.status,
        pillar: req.query.pillar
      };
      const projects = await dataService.getProjects(filters);
      res.json({ success: true, data: projects, count: projects.length });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /:id — Récupérer un projet par son ID
   */
  router.get('/:id', async (req, res, next) => {
    try {
      const project = await dataService.getProject(req.params.id);
      if (!project) {
        throw createError('Projet introuvable', 404);
      }
      res.json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Remplacer tous les projets (sync bulk)
   * Body : tableau de projets
   */
  router.put('/', async (req, res, next) => {
    try {
      if (!Array.isArray(req.body)) {
        throw createError('Un tableau de projets est requis', 400);
      }
      await dataService.save('projects', req.body);
      broadcast('projects', req.body);
      res.json({ success: true, data: req.body, count: req.body.length });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST / — Créer un nouveau projet
   * Body : { title, pillar, weekNumber?, notes? }
   */
  router.post('/', async (req, res, next) => {
    try {
      const { title, pillar, weekNumber, notes } = req.body;

      if (!title || title.trim().length === 0) {
        throw createError('Le titre du projet est requis', 400);
      }

      const project = await dataService.createProject({ title: title.trim(), pillar, weekNumber, notes });
      broadcast('projects', await dataService.getProjects());
      res.status(201).json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /:id — Mettre à jour un projet
   * Body : mise à jour partielle
   */
  router.put('/:id', async (req, res, next) => {
    try {
      const project = await dataService.updateProject(req.params.id, req.body);
      if (!project) {
        throw createError('Projet introuvable', 404);
      }
      broadcast('projects', await dataService.getProjects());
      res.json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /:id/cascade/:index — Mettre à jour le statut d'un élément de la cascade
   * Body : { status }
   */
  router.put('/:id/cascade/:index', async (req, res, next) => {
    try {
      const { status } = req.body;
      const index = parseInt(req.params.index, 10);

      if (isNaN(index) || index < 0) {
        throw createError('Index de cascade invalide', 400);
      }
      if (!status) {
        throw createError('Le statut est requis', 400);
      }

      const project = await dataService.updateCascadeItem(req.params.id, index, status);
      if (!project) {
        throw createError('Projet ou élément de cascade introuvable', 404);
      }

      broadcast('projects', await dataService.getProjects());
      res.json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /:id/checklist/:checkId — Basculer l'état d'un élément de la checklist
   * Body : { done }
   */
  router.put('/:id/checklist/:checkId', async (req, res, next) => {
    try {
      const { done } = req.body;

      if (typeof done !== 'boolean') {
        throw createError('Le champ "done" (boolean) est requis', 400);
      }

      const project = await dataService.toggleChecklistItem(req.params.id, req.params.checkId, done);
      if (!project) {
        throw createError('Projet ou élément de checklist introuvable', 404);
      }

      broadcast('projects', await dataService.getProjects());
      res.json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  });

  /**
   * DELETE /:id — Supprimer un projet
   */
  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await dataService.deleteProject(req.params.id);
      if (!deleted) {
        throw createError('Projet introuvable', 404);
      }
      broadcast('projects', await dataService.getProjects());
      res.json({ success: true, message: 'Projet supprimé' });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
