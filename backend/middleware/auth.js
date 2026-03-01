/**
 * Middleware d'authentification par clé API
 * Vérifie le header X-API-Key ou le paramètre query ?api_key=
 * Exempte les requêtes OPTIONS et le endpoint /health
 */

const config = require('../config');

function authMiddleware(req, res, next) {
  // Exempter les requêtes OPTIONS (pre-flight CORS)
  if (req.method === 'OPTIONS') {
    return next();
  }

  // Exempter le endpoint de santé
  if (req.path === '/health') {
    return next();
  }

  // Récupérer la clé depuis le header ou le query param
  const apiKey = req.headers['x-api-key'] || req.query.api_key;

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: 'Authentification requise',
      message: 'Veuillez fournir une clé API via le header X-API-Key ou le paramètre ?api_key='
    });
  }

  if (apiKey !== config.apiKey) {
    return res.status(401).json({
      success: false,
      error: 'Clé API invalide',
      message: 'La clé API fournie est incorrecte'
    });
  }

  // Clé valide, continuer
  next();
}

module.exports = authMiddleware;
