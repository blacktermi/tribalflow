/**
 * Middleware de gestion centralisée des erreurs
 * Capture toutes les erreurs non gérées et renvoie une réponse JSON structurée
 */

function errorHandler(err, req, res, _next) {
  // Journaliser l'erreur dans la console
  console.error(`[ERREUR] ${new Date().toISOString()} — ${req.method} ${req.originalUrl}`);
  console.error(err.stack || err.message || err);

  // Déterminer le code de statut HTTP
  const statusCode = err.statusCode || err.status || 500;

  // Construire la réponse d'erreur
  const response = {
    success: false,
    error: err.message || 'Erreur interne du serveur',
    ...(process.env.NODE_ENV !== 'production' && {
      stack: err.stack,
      details: err.details || null
    })
  };

  res.status(statusCode).json(response);
}

/**
 * Crée une erreur avec un code de statut personnalisé
 * @param {string} message - Message d'erreur
 * @param {number} statusCode - Code HTTP
 * @returns {Error}
 */
function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

module.exports = { errorHandler, createError };
