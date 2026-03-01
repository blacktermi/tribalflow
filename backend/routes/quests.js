/**
 * Routes — Quêtes (Gamification)
 * Récupération des quêtes quotidiennes et complétion
 */

const { Router } = require('express');
const { createError } = require('../middleware/errorHandler');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Récupérer les quêtes du jour
   * Les quêtes sont automatiquement regénérées chaque jour
   */
  router.get('/', async (req, res, next) => {
    try {
      const quests = await dataService.getQuests();
      res.json({ success: true, data: quests });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Remplacer les quêtes (sync bulk)
   */
  router.put('/', async (req, res, next) => {
    try {
      await dataService.save('quests', req.body);
      broadcast('quests', req.body);
      res.json({ success: true, data: req.body });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /:id/complete — Marquer une quête comme complétée
   * Ajoute automatiquement l'XP au profil
   */
  router.put('/:id/complete', async (req, res, next) => {
    try {
      const quest = await dataService.completeQuest(req.params.id);
      if (!quest) {
        throw createError('Quête introuvable', 404);
      }

      // Diffuser les mises à jour des quêtes et du profil
      const [quests, profile] = await Promise.all([
        dataService.getQuests(),
        dataService.getProfile()
      ]);
      broadcast('quests', quests);
      broadcast('profile', profile);

      res.json({ success: true, data: quest });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
