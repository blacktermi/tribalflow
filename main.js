const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');

const DATA_DIR = path.join(app.getPath('userData'), 'tribal-flow-data');

// --- Backend Process ---
let backendProcess = null;

function startBackend() {
  const backendPath = path.join(__dirname, 'backend', 'server.js');
  if (!fs.existsSync(backendPath)) {
    console.warn('[Tribal Flow] Backend server.js introuvable:', backendPath);
    return;
  }

  // Trouver le bon exécutable Node.js (pas Electron)
  const nodePath = (() => {
    const candidates = [
      '/usr/local/bin/node',
      '/opt/homebrew/bin/node',
      '/usr/bin/node'
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }
    // Fallback: utiliser process.execPath si ce n'est pas Electron
    return process.execPath;
  })();

  backendProcess = spawn(nodePath, [backendPath], {
    cwd: path.join(__dirname, 'backend'),
    env: { ...process.env, PORT: '3847' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  backendProcess.stdout.on('data', (data) => {
    console.log(`[Backend] ${data.toString().trim()}`);
  });

  backendProcess.stderr.on('data', (data) => {
    console.error(`[Backend] ${data.toString().trim()}`);
  });

  backendProcess.on('error', (err) => {
    console.error('[Backend] Erreur de lancement:', err.message);
    backendProcess = null;
  });

  backendProcess.on('exit', (code) => {
    console.log(`[Backend] Processus terminé (code ${code})`);
    backendProcess = null;
  });

  console.log('[Tribal Flow] Backend démarré (PID:', backendProcess.pid, ')');
}

function stopBackend() {
  if (backendProcess) {
    backendProcess.kill('SIGTERM');
    backendProcess = null;
    console.log('[Tribal Flow] Backend arrêté');
  }
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadJSON(name) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (fs.existsSync(filePath)) {
    try { return JSON.parse(fs.readFileSync(filePath, 'utf-8')); }
    catch { return null; }
  }
  return null;
}

function saveJSON(name, data) {
  ensureDataDir();
  fs.writeFileSync(path.join(DATA_DIR, `${name}.json`), JSON.stringify(data, null, 2), 'utf-8');
}

// --- Backend HTTP Client ---

function backendRequest(method, endpoint, body = null) {
  const settings = loadJSON('settings');
  const backendUrl = settings?.backendUrl || 'http://localhost:3847';
  const apiKey = settings?.backendApiKey || 'tribal-flow-dev-key-2026';

  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, backendUrl);
    const client = url.protocol === 'https:' ? https : http;

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey
      },
      timeout: 120000
    };

    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data: null });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 10, y: 12 },
    backgroundColor: '#f2f4f8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.loadFile('index.html');
}

// --- IPC Handlers ---

ipcMain.handle('data:load', (_e, name) => loadJSON(name));
ipcMain.handle('data:save', (_e, name, data) => { saveJSON(name, data); return true; });

ipcMain.handle('app:ready', () => {
  ensureDataDir();
  return {
    settings: loadJSON('settings'),
    projects: loadJSON('projects'),
    ideas: loadJSON('ideas'),
    calendar: loadJSON('calendar'),
    stats: loadJSON('stats'),
    profile: loadJSON('profile'),
    quests: loadJSON('quests'),
    tasks: loadJSON('tasks'),
    timerSessions: loadJSON('timerSessions'),
    studioThumbnails: loadJSON('studioThumbnails')
  };
});

ipcMain.handle('app:datapath', () => DATA_DIR);

ipcMain.handle('notification:send', (_e, title, body) => {
  if (Notification.isSupported()) {
    new Notification({ title, body, silent: false }).show();
  }
  return true;
});

// --- Backend Sync Handlers ---

ipcMain.handle('backend:health', async () => {
  try {
    const result = await backendRequest('GET', '/health');
    return { ok: true, data: result.data };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('backend:push', async () => {
  try {
    const collections = ['projects', 'ideas', 'calendar', 'stats', 'profile', 'quests', 'settings'];
    const results = {};

    for (const name of collections) {
      const data = loadJSON(name);
      if (data) {
        const endpoint = name === 'stats' || name === 'calendar' || name === 'settings' || name === 'profile'
          ? `/api/v1/${name}`
          : `/api/v1/${name}`;

        if (Array.isArray(data)) {
          // For collections (projects, ideas), push each item
          for (const item of data) {
            try {
              await backendRequest('POST', `/api/v1/${name}`, item);
            } catch { /* skip duplicates */ }
          }
        } else {
          await backendRequest('PUT', `/api/v1/${name}`, data);
        }
        results[name] = 'ok';
      }
    }

    return { ok: true, results };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('backend:pull', async () => {
  try {
    const collections = ['projects', 'ideas', 'calendar', 'stats', 'profile', 'quests'];
    const results = {};

    for (const name of collections) {
      const result = await backendRequest('GET', `/api/v1/${name}`);
      if (result.status === 200 && result.data) {
        const payload = result.data.data || result.data;
        if (payload && (Array.isArray(payload) ? payload.length > 0 : Object.keys(payload).length > 0)) {
          saveJSON(name, payload);
          results[name] = 'ok';
        }
      }
    }

    return { ok: true, results };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('backend:request', async (_e, method, endpoint, body) => {
  try {
    const result = await backendRequest(method, endpoint, body);
    return { ok: true, ...result };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- Scheduled Reminders ---
let reminderInterval = null;

function startReminderCheck() {
  if (reminderInterval) clearInterval(reminderInterval);
  reminderInterval = setInterval(() => {
    const settings = loadJSON('settings');
    if (!settings || !settings.notifications) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    if (timeStr === (settings.reminderTime || '09:00')) {
      const profile = loadJSON('profile');
      const streak = profile ? profile.streak || 0 : 0;
      if (Notification.isSupported()) {
        new Notification({
          title: 'Tribal Flow — C\'est l\'heure !',
          body: `Tes quêtes du jour t'attendent. Streak actuel : ${streak} jours.`,
          silent: false
        }).show();
      }
    }
  }, 60000);
}

app.whenReady().then(() => {
  startBackend();
  // Attendre un peu que le backend démarre avant d'ouvrir la fenêtre
  setTimeout(() => {
    createWindow();
    startReminderCheck();
  }, 1500);
});

app.on('window-all-closed', () => {
  if (reminderInterval) clearInterval(reminderInterval);
  stopBackend();
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
