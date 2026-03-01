/**
 * Routes YouTube — Tribal Flow API
 * Synchronisation des stats vidéo via YouTube Data API v3
 */

const { Router } = require('express');
const https = require('https');
const config = require('../config');

// ---------------------------------------------------------------------------
// Appel YouTube Data API v3 via HTTPS natif
// ---------------------------------------------------------------------------

function youtubeGet(path, apiKey) {
  return new Promise((resolve, reject) => {
    const url = `https://www.googleapis.com/youtube/v3${path}&key=${apiKey}`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message || 'Erreur YouTube API'));
            return;
          }
          resolve(parsed);
        } catch (e) {
          reject(new Error('Réponse YouTube invalide'));
        }
      });
    }).on('error', reject);
  });
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

module.exports = function (dataService, broadcast) {
  const router = Router();

  /**
   * GET /channel-videos — Récupère les dernières vidéos d'une chaîne avec leurs stats
   * Query: ?maxResults=20
   */
  router.get('/channel-videos', async (req, res, next) => {
    try {
      const settings = await dataService.load('settings') || {};
      const apiKey = settings.youtubeApiKey || config.youtubeApiKey;
      const channelId = settings.youtubeChannelId || config.youtubeChannelId;

      if (!apiKey) {
        return res.status(400).json({ success: false, error: 'Clé API YouTube non configurée. Allez dans Settings.' });
      }
      if (!channelId) {
        return res.status(400).json({ success: false, error: 'ID de chaîne YouTube non configuré. Allez dans Settings.' });
      }

      const maxResults = Math.min(parseInt(req.query.maxResults) || 50, 50);

      // 1. Récupérer les uploads playlist ID
      const channelData = await youtubeGet(
        `/channels?part=contentDetails&id=${channelId}`, apiKey
      );
      const uploadsPlaylistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsPlaylistId) {
        return res.status(404).json({ success: false, error: 'Chaîne YouTube introuvable ou sans vidéos.' });
      }

      // 2. Récupérer les dernières vidéos de la playlist uploads
      const playlistData = await youtubeGet(
        `/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}`, apiKey
      );
      const videoIds = (playlistData.items || []).map(item => item.snippet.resourceId.videoId);

      if (videoIds.length === 0) {
        return res.json({ success: true, data: [] });
      }

      // 3. Récupérer les stats de chaque vidéo
      const statsData = await youtubeGet(
        `/videos?part=statistics,snippet,contentDetails&id=${videoIds.join(',')}`, apiKey
      );

      const videos = (statsData.items || []).map(video => {
        const stats = video.statistics || {};
        const duration = video.contentDetails?.duration || '';
        // Convertir ISO 8601 duration en secondes
        const durationMatch = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        const seconds = durationMatch
          ? (parseInt(durationMatch[1] || 0) * 3600) + (parseInt(durationMatch[2] || 0) * 60) + parseInt(durationMatch[3] || 0)
          : 0;

        return {
          videoId: video.id,
          title: video.snippet.title,
          publishedAt: video.snippet.publishedAt,
          thumbnail: video.snippet.thumbnails?.medium?.url || '',
          duration: seconds,
          isShort: seconds <= 90,
          metrics: {
            views: parseInt(stats.viewCount) || 0,
            likes: parseInt(stats.likeCount) || 0,
            comments: parseInt(stats.commentCount) || 0,
            shares: 0 // YouTube API ne fournit pas les partages
          }
        };
      });

      res.json({ success: true, data: videos, count: videos.length });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /sync-project — Matche les vidéos YouTube avec un projet et met à jour les métriques
   * Body: { projectId }
   */
  router.post('/sync-project', async (req, res, next) => {
    try {
      const { projectId } = req.body;
      if (!projectId) {
        return res.status(400).json({ success: false, error: 'projectId requis' });
      }

      const settings = await dataService.load('settings') || {};
      const apiKey = settings.youtubeApiKey || config.youtubeApiKey;
      const channelId = settings.youtubeChannelId || config.youtubeChannelId;

      if (!apiKey || !channelId) {
        return res.status(400).json({ success: false, error: 'YouTube non configuré. Allez dans Settings.' });
      }

      // Charger le projet
      const projects = await dataService.load('projects');
      const project = projects.find(p => p.id === projectId);
      if (!project) {
        return res.status(404).json({ success: false, error: 'Projet introuvable' });
      }

      // Récupérer les uploads
      const channelData = await youtubeGet(
        `/channels?part=contentDetails&id=${channelId}`, apiKey
      );
      const uploadsPlaylistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsPlaylistId) {
        return res.status(404).json({ success: false, error: 'Chaîne introuvable.' });
      }

      const playlistData = await youtubeGet(
        `/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50`, apiKey
      );
      const videoIds = (playlistData.items || []).map(item => item.snippet.resourceId.videoId);

      if (videoIds.length === 0) {
        return res.json({ success: true, matched: 0 });
      }

      const statsData = await youtubeGet(
        `/videos?part=statistics,snippet,contentDetails&id=${videoIds.join(',')}`, apiKey
      );

      const videos = (statsData.items || []).map(video => {
        const stats = video.statistics || {};
        const duration = video.contentDetails?.duration || '';
        const durationMatch = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        const seconds = durationMatch
          ? (parseInt(durationMatch[1] || 0) * 3600) + (parseInt(durationMatch[2] || 0) * 60) + parseInt(durationMatch[3] || 0)
          : 0;
        return {
          videoId: video.id,
          title: video.snippet.title.toLowerCase(),
          titleOriginal: video.snippet.title,
          isShort: seconds <= 90,
          metrics: {
            views: parseInt(stats.viewCount) || 0,
            likes: parseInt(stats.likeCount) || 0,
            comments: parseInt(stats.commentCount) || 0,
            shares: 0
          }
        };
      });

      // Matching : par videoId stocké, ou par titre du projet
      const projectTitle = project.title.toLowerCase();
      const titleWords = projectTitle.split(/\s+/).filter(w => w.length > 3);

      let matched = 0;
      project.cascade.forEach(item => {
        // Si un videoId est déjà stocké, chercher directement
        if (item.youtubeVideoId) {
          const video = videos.find(v => v.videoId === item.youtubeVideoId);
          if (video) {
            item.metrics = video.metrics;
            matched++;
            return;
          }
        }

        // Sinon, matching par titre + type
        if (item.platform !== 'youtube' && item.platform !== 'multi') return;

        const isLongContent = item.type === 'youtube_long';
        const candidates = videos.filter(v => isLongContent ? !v.isShort : v.isShort);

        // Score de matching par mots communs
        let bestMatch = null;
        let bestScore = 0;

        candidates.forEach(video => {
          let score = 0;
          titleWords.forEach(word => {
            if (video.title.includes(word)) score++;
          });
          if (score > bestScore) {
            bestScore = score;
            bestMatch = video;
          }
        });

        // Minimum 2 mots en commun pour matcher
        if (bestMatch && bestScore >= 2) {
          item.metrics = bestMatch.metrics;
          item.youtubeVideoId = bestMatch.videoId;
          item.youtubeTitle = bestMatch.titleOriginal;
          matched++;
          // Retirer la vidéo des candidates pour éviter les doublons
          const idx = videos.findIndex(v => v.videoId === bestMatch.videoId);
          if (idx !== -1) videos.splice(idx, 1);
        }
      });

      if (matched > 0) {
        project.updatedAt = new Date().toISOString();
        await dataService.save('projects', projects);
        broadcast({ type: 'project:updated', data: project });
      }

      res.json({ success: true, matched, project });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
