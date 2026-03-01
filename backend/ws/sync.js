/**
 * WebSocket — Synchronisation en temps réel
 * Gère les connexions clients, les abonnements et la diffusion des mises à jour
 *
 * Protocole :
 *   Client -> Serveur : { type: 'subscribe', collections: ['projects', 'ideas'] }
 *   Serveur -> Client : { type: 'update', collection: 'projects', data: [...] }
 *   Serveur -> Client : { type: 'pong' } (heartbeat)
 */

const WebSocket = require('ws');

/**
 * Initialise le serveur WebSocket
 * @param {import('http').Server} server - Serveur HTTP existant
 * @returns {Object} { wss, broadcast } - Instance WSS et fonction de diffusion
 */
function initWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  // Stockage des abonnements par client
  const clients = new Map();

  console.log('[WebSocket] Serveur initialisé');

  wss.on('connection', (ws, req) => {
    const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const clientIp = req.socket.remoteAddress;

    console.log(`[WebSocket] Nouvelle connexion : ${clientId} (${clientIp})`);

    // Initialiser les abonnements du client (par défaut : tout)
    clients.set(ws, {
      id: clientId,
      subscriptions: new Set(['projects', 'ideas', 'calendar', 'stats', 'profile', 'quests', 'settings']),
      isAlive: true
    });

    // Confirmer la connexion
    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      message: 'Connexion établie avec Tribal Flow'
    }));

    // Gérer les messages entrants
    ws.on('message', (rawMessage) => {
      try {
        const message = JSON.parse(rawMessage.toString());
        handleMessage(ws, message, clients);
      } catch (err) {
        console.error(`[WebSocket] Message invalide de ${clientId}:`, err.message);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Format de message invalide (JSON attendu)'
        }));
      }
    });

    // Gérer la réponse au pong (heartbeat)
    ws.on('pong', () => {
      const client = clients.get(ws);
      if (client) client.isAlive = true;
    });

    // Gérer la déconnexion
    ws.on('close', () => {
      console.log(`[WebSocket] Déconnexion : ${clientId}`);
      clients.delete(ws);
    });

    // Gérer les erreurs
    ws.on('error', (err) => {
      console.error(`[WebSocket] Erreur pour ${clientId}:`, err.message);
      clients.delete(ws);
    });
  });

  // Heartbeat : ping toutes les 30 secondes
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const client = clients.get(ws);

      if (!client || !client.isAlive) {
        // Le client n'a pas répondu au dernier ping, déconnecter
        console.log(`[WebSocket] Client inactif, déconnexion : ${client?.id || 'inconnu'}`);
        clients.delete(ws);
        return ws.terminate();
      }

      client.isAlive = false;
      ws.ping();
    });
  }, 30000);

  // Nettoyer à la fermeture du serveur
  wss.on('close', () => {
    clearInterval(heartbeatInterval);
    console.log('[WebSocket] Serveur fermé');
  });

  /**
   * Fonction de diffusion vers les clients abonnés
   * @param {string} collection - Nom de la collection modifiée
   * @param {any} data - Données mises à jour
   */
  function broadcast(collection, data) {
    const message = JSON.stringify({
      type: 'update',
      collection,
      data,
      timestamp: new Date().toISOString()
    });

    let count = 0;
    wss.clients.forEach((ws) => {
      if (ws.readyState !== WebSocket.OPEN) return;

      const client = clients.get(ws);
      if (client && client.subscriptions.has(collection)) {
        ws.send(message);
        count++;
      }
    });

    if (count > 0) {
      console.log(`[WebSocket] Diffusion "${collection}" vers ${count} client(s)`);
    }
  }

  return { wss, broadcast };
}

/**
 * Gère les messages entrants des clients
 * @param {WebSocket} ws
 * @param {Object} message
 * @param {Map} clients
 */
function handleMessage(ws, message, clients) {
  const client = clients.get(ws);
  if (!client) return;

  switch (message.type) {
    case 'subscribe':
      // Mettre à jour les abonnements du client
      if (Array.isArray(message.collections)) {
        client.subscriptions = new Set(message.collections);
        ws.send(JSON.stringify({
          type: 'subscribed',
          collections: [...client.subscriptions]
        }));
        console.log(`[WebSocket] ${client.id} abonné à : ${[...client.subscriptions].join(', ')}`);
      }
      break;

    case 'unsubscribe':
      // Retirer des abonnements
      if (Array.isArray(message.collections)) {
        message.collections.forEach(c => client.subscriptions.delete(c));
        ws.send(JSON.stringify({
          type: 'unsubscribed',
          collections: message.collections
        }));
      }
      break;

    case 'ping':
      // Répondre au ping client
      ws.send(JSON.stringify({ type: 'pong' }));
      break;

    default:
      ws.send(JSON.stringify({
        type: 'error',
        message: `Type de message non reconnu : ${message.type}`
      }));
  }
}

module.exports = { initWebSocket };
