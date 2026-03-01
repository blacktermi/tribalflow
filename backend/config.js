/**
 * Configuration centralisée de Tribal Flow Backend
 * Charge les variables d'environnement et fournit les valeurs par défaut
 */

const path = require('path');

module.exports = {
  // Port du serveur HTTP
  port: parseInt(process.env.PORT, 10) || 3847,

  // Clé API pour l'authentification
  apiKey: process.env.API_KEY || 'tribal-flow-dev-key-2026',

  // Origines autorisées pour le CORS (séparées par des virgules)
  corsOrigins: (process.env.CORS_ORIGINS || '*').split(',').map(o => o.trim()),

  // Répertoire de stockage des données JSON
  dataDir: process.env.DATA_DIR || path.join(__dirname, 'data'),

  // Activer/désactiver le WebSocket
  wsEnabled: process.env.WS_ENABLED !== 'false',

  // OpenRouter API (génération de scripts IA)
  openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
  openrouterDefaultModel: process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-sonnet-4-6',

  // YouTube Data API v3
  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
  youtubeChannelId: process.env.YOUTUBE_CHANNEL_ID || '',

  // Fal.ai (génération de miniatures)
  falApiKey: process.env.FAL_API_KEY || '',
  falDefaultModel: process.env.FAL_DEFAULT_MODEL || 'fal-ai/bytedance/seedream/v4.5/edit'
};
