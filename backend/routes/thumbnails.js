/**
 * Routes Thumbnails — Tribal Flow API
 * Génération de miniatures YouTube via Fal.ai API
 * Modèles : Seedream 4.5 (edit/text-to-image), Nano Banana Pro
 */

const { Router } = require('express');
const https = require('https');
const config = require('../config');

// ---------------------------------------------------------------------------
// Modèles supportés
// ---------------------------------------------------------------------------

const MODELS = {
  'seedream': {
    editId: 'fal-ai/bytedance/seedream/v4.5/edit',
    textId: 'fal-ai/bytedance/seedream/v4.5/text-to-image',
    label: 'Seedream 4.5',
    supportsImages: true,
    cost: '$0.04'
  },
  'nano-banana-pro': {
    textId: 'fal-ai/nano-banana-pro',
    label: 'Nano Banana Pro',
    supportsImages: false,
    cost: '$0.15'
  }
};

// ---------------------------------------------------------------------------
// Appel Fal.ai API via HTTPS natif
// ---------------------------------------------------------------------------

function callFalApi(modelId, apiKey, input) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(input);

    const options = {
      hostname: 'fal.run',
      path: `/${modelId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Key ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 120000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 400) {
            const errMsg = parsed.detail || parsed.error || parsed.message || `Erreur Fal.ai (${res.statusCode})`;
            reject(new Error(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg)));
            return;
          }
          resolve(parsed);
        } catch (e) {
          reject(new Error('Réponse Fal.ai invalide'));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout Fal.ai (120s)')); });
    req.write(body);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Upload d'image base64 vers Fal.ai CDN (2 étapes : token + upload)
// ---------------------------------------------------------------------------

function _httpsJson(method, hostname, path, headers, body) {
  return new Promise((resolve, reject) => {
    const opts = { hostname, path, method, headers, timeout: 30000 };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, data: data }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (body) req.write(body);
    req.end();
  });
}

function _httpsUploadRaw(method, fullUrl, headers, buffer) {
  return new Promise((resolve, reject) => {
    const url = new URL(fullUrl);
    const opts = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method,
      headers: { ...headers, 'Content-Length': buffer.length },
      timeout: 30000
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, data: data }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout upload')); });
    req.write(buffer);
    req.end();
  });
}

async function uploadImageToFalStorage(apiKey, base64Data, fileName) {
  const base64Clean = base64Data.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  const contentType = base64Data.match(/^data:([^;]+);/)?.[1] || 'image/jpeg';

  // Étape 1 : obtenir un token d'upload
  const tokenRes = await _httpsJson('POST', 'rest.alpha.fal.ai',
    '/storage/auth/token?storage_type=fal-cdn-v3',
    { 'Authorization': `Key ${apiKey}`, 'Content-Type': 'application/json' },
    JSON.stringify({ content_type: contentType, file_name: fileName || 'image.jpg' })
  );

  if (!tokenRes.data?.token || !tokenRes.data?.base_url) {
    throw new Error('Impossible d\'obtenir un token d\'upload Fal.ai: ' + JSON.stringify(tokenRes.data));
  }

  const { token, base_url } = tokenRes.data;

  // Étape 2 : uploader le fichier
  const uploadRes = await _httpsUploadRaw('POST', `${base_url}/files/upload`,
    { 'Authorization': `Bearer ${token}`, 'Content-Type': contentType },
    buffer
  );

  const accessUrl = uploadRes.data?.access_url || uploadRes.data?.url;
  if (!accessUrl) {
    throw new Error('Upload Fal.ai échoué: ' + JSON.stringify(uploadRes.data));
  }

  console.log('[Thumbnails] Image uploadée:', accessUrl);
  return accessUrl;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET /models — Liste les modèles disponibles
   */
  router.get('/models', (req, res) => {
    res.json({ success: true, data: MODELS });
  });

  /**
   * GET /youtube-proxy?videoId=xxx — Proxy miniature YouTube (évite CORS)
   * Retourne l'image en base64 data URI
   */
  router.get('/youtube-proxy', (req, res, next) => {
    const { videoId } = req.query;
    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({ success: false, error: 'videoId invalide' });
    }

    // Tester maxresdefault d'abord, fallback sddefault
    const tryUrl = (quality) => {
      return new Promise((resolve, reject) => {
        https.get(`https://img.youtube.com/vi/${videoId}/${quality}.jpg`, (imgRes) => {
          if (imgRes.statusCode === 200) {
            const chunks = [];
            imgRes.on('data', c => chunks.push(c));
            imgRes.on('end', () => {
              const buffer = Buffer.concat(chunks);
              // Vérifier que ce n'est pas le placeholder 120x90
              if (buffer.length < 5000 && quality === 'maxresdefault') {
                reject(new Error('placeholder'));
              } else {
                resolve({ base64: `data:image/jpeg;base64,${buffer.toString('base64')}`, quality, width: quality === 'maxresdefault' ? 1280 : 640 });
              }
            });
          } else {
            reject(new Error(`HTTP ${imgRes.statusCode}`));
          }
        }).on('error', reject);
      });
    };

    tryUrl('maxresdefault')
      .catch(() => tryUrl('sddefault'))
      .catch(() => tryUrl('hqdefault'))
      .then(data => res.json({ success: true, data }))
      .catch(err => res.status(404).json({ success: false, error: 'Miniature introuvable' }));
  });

  /**
   * POST /generate — Génère une miniature
   * Body : { projectId, prompt, model, referenceImage?, faceImage?, aspectRatio? }
   * referenceImage et faceImage sont en base64 (data:image/...)
   */
  router.post('/generate', async (req, res, next) => {
    try {
      const { projectId, prompt, model, referenceImage, faceImage, aspectRatio } = req.body;

      if (!prompt || prompt.trim().length === 0) {
        return res.status(400).json({ success: false, error: 'Le prompt est requis' });
      }

      const modelKey = model || 'seedream';
      const modelInfo = MODELS[modelKey];
      if (!modelInfo) {
        return res.status(400).json({
          success: false,
          error: `Modèle invalide. Modèles disponibles : ${Object.keys(MODELS).join(', ')}`
        });
      }

      // Récupérer la clé API
      const settings = await dataService.load('settings') || {};
      const apiKey = settings.falApiKey || config.falApiKey;
      if (!apiKey) {
        return res.status(400).json({
          success: false,
          error: 'Clé API Fal.ai non configurée. Allez dans Settings.'
        });
      }

      // Préparer les images de référence
      const imageUrls = [];
      if (referenceImage && modelInfo.supportsImages) {
        try {
          const refUrl = await uploadImageToFalStorage(apiKey, referenceImage, 'reference.jpg');
          if (refUrl) imageUrls.push(refUrl);
        } catch (e) {
          console.warn('[Thumbnails] Upload référence échoué:', e.message);
        }
      }
      if (faceImage && modelInfo.supportsImages) {
        try {
          const faceUrl = await uploadImageToFalStorage(apiKey, faceImage, 'face.jpg');
          if (faceUrl) imageUrls.push(faceUrl);
        } catch (e) {
          console.warn('[Thumbnails] Upload visage échoué:', e.message);
        }
      }

      // Mapping des formats Seedream → Nano Banana Pro
      const SEEDREAM_TO_RATIO = {
        'landscape_16_9': '16:9',
        'landscape_4_3': '4:3',
        'square_hd': '1:1',
        'square': '1:1',
        'portrait_4_3': '3:4',
        'portrait_16_9': '9:16'
      };

      const imageSize = aspectRatio || 'landscape_16_9';

      // Construire le payload et choisir le bon endpoint
      let input = {};
      let effectiveModelId;

      if (modelKey === 'seedream') {
        // Seedream 4.5 : Edit si images fournies, sinon Text-to-Image
        if (imageUrls.length > 0) {
          effectiveModelId = modelInfo.editId;
          input = {
            prompt: prompt.trim(),
            image_urls: imageUrls,
            image_size: imageSize,
            num_images: 1
          };
        } else {
          effectiveModelId = modelInfo.textId;
          input = {
            prompt: prompt.trim(),
            image_size: imageSize,
            num_images: 1
          };
        }
      } else if (modelKey === 'nano-banana-pro') {
        effectiveModelId = modelInfo.textId;
        input = {
          prompt: prompt.trim(),
          aspect_ratio: SEEDREAM_TO_RATIO[imageSize] || '16:9',
          num_images: 1,
          output_format: 'png',
          resolution: '2K'
        };
      }

      const result = await callFalApi(effectiveModelId, apiKey, input);

      // Extraire l'URL de l'image
      const images = result.images || [];
      if (images.length === 0) {
        return res.status(500).json({ success: false, error: 'Aucune image générée' });
      }

      const thumbnail = {
        id: `thumb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        url: images[0].url,
        width: images[0].width || 1920,
        height: images[0].height || 1080,
        prompt: prompt.trim(),
        model: modelKey,
        modelLabel: modelInfo.label,
        createdAt: new Date().toISOString()
      };

      // Sauvegarder dans le projet si projectId fourni
      if (projectId) {
        const projects = await dataService.load('projects') || [];
        const project = projects.find(p => p.id === projectId);
        if (project) {
          if (!project.thumbnails) project.thumbnails = [];
          project.thumbnails.push(thumbnail);
          project.updatedAt = new Date().toISOString();
          await dataService.save('projects', projects);
          broadcast({ type: 'project:updated', data: project });
        }
      }

      res.json({ success: true, data: thumbnail });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /:projectId — Liste les miniatures d'un projet
   */
  router.get('/:projectId', async (req, res, next) => {
    try {
      const projects = await dataService.load('projects') || [];
      const project = projects.find(p => p.id === req.params.projectId);
      if (!project) {
        return res.status(404).json({ success: false, error: 'Projet introuvable' });
      }
      res.json({ success: true, data: project.thumbnails || [] });
    } catch (err) {
      next(err);
    }
  });

  /**
   * DELETE /:projectId/:thumbId — Supprimer une miniature
   */
  router.delete('/:projectId/:thumbId', async (req, res, next) => {
    try {
      const projects = await dataService.load('projects') || [];
      const project = projects.find(p => p.id === req.params.projectId);
      if (!project || !project.thumbnails) {
        return res.status(404).json({ success: false, error: 'Projet introuvable' });
      }
      const idx = project.thumbnails.findIndex(t => t.id === req.params.thumbId);
      if (idx === -1) {
        return res.status(404).json({ success: false, error: 'Miniature introuvable' });
      }
      project.thumbnails.splice(idx, 1);
      project.updatedAt = new Date().toISOString();
      await dataService.save('projects', projects);
      broadcast({ type: 'project:updated', data: project });
      res.json({ success: true, message: 'Miniature supprimée' });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
