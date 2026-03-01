/**
 * ====================================================
 *  Tribal Flow — Backend API Server
 *  Content Command Center par Tribal Enterprises
 * ====================================================
 *
 *  Point d'entrée principal du serveur Express.js
 *  - API REST montée sur /api/v1/
 *  - WebSocket pour la synchronisation en temps réel
 *  - Fichiers JSON comme stockage (prêt pour MongoDB)
 *  - Arrêt gracieux (SIGTERM / SIGINT)
 */

// Charger les variables d'environnement en premier
require('dotenv').config();

const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');

const config = require('./config');
const authMiddleware = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');
const DataService = require('./services/dataService');
const { initWebSocket } = require('./ws/sync');
const routes = require('./routes');

// ==========================================
// Initialisation de l'application Express
// ==========================================

const app = express();
const server = http.createServer(app);

// Instancier le service de données
const dataService = new DataService(config.dataDir);

// ==========================================
// Middlewares globaux
// ==========================================

// Sécurité HTTP (headers)
app.use(helmet());

// Compression gzip des réponses
app.use(compression());

// Journalisation des requêtes
app.use(morgan('dev'));

// Configuration CORS
app.use(cors({
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origin (Postman, curl, etc.)
    if (!origin) return callback(null, true);

    // Si "*" est dans la liste, tout autoriser
    if (config.corsOrigins.includes('*')) return callback(null, true);

    // Vérifier si l'origin correspond à un pattern autorisé
    const isAllowed = config.corsOrigins.some(allowed => {
      if (allowed.includes('*')) {
        // Convertir le pattern en regex (ex: http://localhost:* -> http://localhost:.*)
        const regex = new RegExp('^' + allowed.replace(/\*/g, '.*') + '$');
        return regex.test(origin);
      }
      return allowed === origin;
    });

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Bloqué par la politique CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-API-Key', 'Authorization']
}));

// Parser le body JSON (limite à 10 Mo)
app.use(express.json({ limit: '10mb' }));

// Parser les données URL-encoded
app.use(express.urlencoded({ extended: true }));

// ==========================================
// WebSocket
// ==========================================

// Fonction de diffusion (no-op si WebSocket désactivé)
let broadcast = () => {};

if (config.wsEnabled) {
  const wsResult = initWebSocket(server);
  broadcast = wsResult.broadcast;
  console.log('[Serveur] WebSocket activé');
} else {
  console.log('[Serveur] WebSocket désactivé');
}

// ==========================================
// Routes
// ==========================================

// Endpoint de santé (sans authentification)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'tribal-flow-backend',
    version: '1.0.0',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    wsEnabled: config.wsEnabled
  });
});

// MCP endpoint (sans authentification — protocole JSON-RPC 2.0)
app.use('/mcp', require('./routes/mcp')(dataService, broadcast));

// Middleware d'authentification (après /health et /mcp)
app.use(authMiddleware);

// Monter toutes les routes API
app.use('/api/v1', routes(dataService, broadcast));

// Route 404 pour les endpoints non trouvés
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint introuvable',
    message: `La route ${req.method} ${req.originalUrl} n'existe pas`,
    availableRoutes: [
      'GET  /health',
      'POST /mcp (MCP JSON-RPC 2.0)',
      'GET  /api/v1/projects',
      'GET  /api/v1/ideas',
      'GET  /api/v1/calendar',
      'GET  /api/v1/stats',
      'GET  /api/v1/profile',
      'GET  /api/v1/quests',
      'GET  /api/v1/settings',
      'GET  /api/v1/search?q=keyword'
    ]
  });
});

// Middleware de gestion des erreurs (doit être en dernier)
app.use(errorHandler);

// ==========================================
// Démarrage du serveur
// ==========================================

server.listen(config.port, () => {
  console.log('');
  console.log('  ╔════════════════════════════════════════════╗');
  console.log('  ║     TRIBAL FLOW — Backend API Server       ║');
  console.log('  ╠════════════════════════════════════════════╣');
  console.log(`  ║  HTTP   : http://localhost:${config.port}           ║`);
  console.log(`  ║  WS     : ws://localhost:${config.port}             ║`);
  console.log(`  ║  Santé  : http://localhost:${config.port}/health    ║`);
  console.log(`  ║  MCP    : http://localhost:${config.port}/mcp        ║`);
  console.log(`  ║  API    : http://localhost:${config.port}/api/v1/   ║`);
  console.log('  ╚════════════════════════════════════════════╝');
  console.log('');
  console.log(`  [Config] Port: ${config.port}`);
  console.log(`  [Config] CORS: ${config.corsOrigins.join(', ')}`);
  console.log(`  [Config] Données: ${config.dataDir}`);
  console.log(`  [Config] WebSocket: ${config.wsEnabled ? 'activé' : 'désactivé'}`);
  console.log('');
});

// ==========================================
// Arrêt gracieux
// ==========================================

function gracefulShutdown(signal) {
  console.log(`\n[Serveur] Signal ${signal} reçu — arrêt en cours...`);

  server.close(() => {
    console.log('[Serveur] Connexions HTTP fermées');
    console.log('[Serveur] Arrêt terminé. À bientôt !');
    process.exit(0);
  });

  // Forcer l'arrêt après 10 secondes
  setTimeout(() => {
    console.error('[Serveur] Arrêt forcé après timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Capturer les erreurs non gérées
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Exception non gérée:', err);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Promesse rejetée non gérée:', reason);
});

module.exports = { app, server };
