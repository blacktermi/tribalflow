/**
 * Agrégateur de routes — Tribal Flow API v1
 * Monte toutes les routes sur le préfixe /api/v1/
 */

const { Router } = require('express');

/**
 * Configure toutes les routes de l'API
 * @param {import('../services/dataService')} dataService - Service de données
 * @param {Function} broadcast - Fonction de diffusion WebSocket
 * @returns {Router}
 */
module.exports = function (dataService, broadcast) {
  const router = Router();

  // Monter chaque groupe de routes
  router.use('/projects', require('./projects')(dataService, broadcast));
  router.use('/ideas', require('./ideas')(dataService, broadcast));
  router.use('/calendar', require('./calendar')(dataService, broadcast));
  router.use('/stats', require('./stats')(dataService, broadcast));
  router.use('/quests', require('./quests')(dataService, broadcast));
  router.use('/profile', require('./profile')(dataService, broadcast));
  router.use('/settings', require('./settings')(dataService, broadcast));
  router.use('/scripts', require('./scripts')(dataService, broadcast));
  router.use('/youtube', require('./youtube')(dataService, broadcast));
  router.use('/thumbnails', require('./thumbnails')(dataService, broadcast));
  router.use('/tasks', require('./tasks')(dataService, broadcast));

  // Route de recherche globale
  router.get('/search', async (req, res, next) => {
    try {
      const query = req.query.q || '';
      const results = await dataService.search(query);
      res.json({ success: true, data: results });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
