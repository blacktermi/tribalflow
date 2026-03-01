/**
 * Routes — Calendrier
 * Lecture et mise à jour des événements du calendrier
 */

const { Router } = require('express');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Récupérer les données du calendrier
   */
  router.get('/', async (req, res, next) => {
    try {
      const calendar = await dataService.getCalendar();
      res.json({ success: true, data: calendar });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Mettre à jour le calendrier
   */
  router.put('/', async (req, res, next) => {
    try {
      const calendar = await dataService.updateCalendar(req.body);
      broadcast('calendar', calendar);
      res.json({ success: true, data: calendar });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
