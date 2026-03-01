/**
 * Routes — Profil utilisateur
 * Gestion du profil, XP et système de niveau
 */

const { Router } = require('express');
const { createError } = require('../middleware/errorHandler');

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET / — Récupérer le profil utilisateur
   */
  router.get('/', async (req, res, next) => {
    try {
      const profile = await dataService.getProfile();
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT / — Mettre à jour le profil
   */
  router.put('/', async (req, res, next) => {
    try {
      const profile = await dataService.updateProfile(req.body);
      broadcast('profile', profile);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /xp — Ajouter de l'XP au profil
   * Body : { amount, reason }
   */
  router.post('/xp', async (req, res, next) => {
    try {
      const { amount, reason } = req.body;

      if (!amount || typeof amount !== 'number' || amount <= 0) {
        throw createError('Le montant d\'XP doit être un nombre positif', 400);
      }

      const result = await dataService.addXP(amount, reason || '');
      broadcast('profile', await dataService.getProfile());

      res.json({
        success: true,
        data: result,
        message: result.leveledUp
          ? `Niveau supérieur ! Vous êtes maintenant niveau ${result.level} — ${result.title}`
          : `+${amount} XP ajoutés`
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
