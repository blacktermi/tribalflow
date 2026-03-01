/**
 * Routes — Statistiques / KPIs
 * Lecture et mise à jour des indicateurs de performance
 */

const { Router } = require('express');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Récupérer les statistiques (calculées en temps réel)
   */
  router.get('/', async (req, res, next) => {
    try {
      const stats = await dataService.getStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Mettre à jour les statistiques manuellement
   */
  router.put('/', async (req, res, next) => {
    try {
      const stats = await dataService.updateStats(req.body);
      broadcast('stats', stats);
      res.json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
