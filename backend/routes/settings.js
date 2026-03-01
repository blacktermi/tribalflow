/**
 * Routes — Paramètres
 * Lecture et mise à jour de la configuration de l'application
 */

const { Router } = require('express');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Récupérer les paramètres
   */
  router.get('/', async (req, res, next) => {
    try {
      const settings = await dataService.getSettings();
      res.json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Mettre à jour les paramètres
   */
  router.put('/', async (req, res, next) => {
    try {
      const settings = await dataService.updateSettings(req.body);
      broadcast('settings', settings);
      res.json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
