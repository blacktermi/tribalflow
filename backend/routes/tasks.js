/**
 * Routes — Tâches (Kanban + Timer)
 * CRUD tâches avec gestion de statut et sessions de timer
 */

const { Router } = require('express');

module.exports = function (dataService, broadcast) {
  const router = Router();

  // GET / — Liste toutes les tâches
  router.get('/', async (req, res, next) => {
    try {
      const tasks = await dataService.load('tasks') || [];
      res.json({ success: true, data: tasks });
    } catch (err) {
      next(err);
    }
  });

  // PUT / — Sync bulk (remplace tout)
  router.put('/', async (req, res, next) => {
    try {
      await dataService.save('tasks', req.body);
      broadcast('tasks', req.body);
      res.json({ success: true, data: req.body });
    } catch (err) {
      next(err);
    }
  });

  // POST / — Créer une tâche
  router.post('/', async (req, res, next) => {
    try {
      const { title, description, priority, dueDate, projectId } = req.body;
      if (!title || title.trim().length === 0) {
        return res.status(400).json({ success: false, error: 'Le titre est requis' });
      }
      const tasks = await dataService.load('tasks') || [];
      const task = {
        id: `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        title: title.trim(),
        description: description || '',
        status: 'a_faire',
        priority: priority || 'moyenne',
        dueDate: dueDate || null,
        projectId: projectId || null,
        totalFocusTime: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedAt: null
      };
      tasks.push(task);
      await dataService.save('tasks', tasks);
      broadcast('tasks', tasks);
      res.status(201).json({ success: true, data: task });
    } catch (err) {
      next(err);
    }
  });

  // PUT /:id — Mettre à jour une tâche
  router.put('/:id', async (req, res, next) => {
    try {
      const tasks = await dataService.load('tasks') || [];
      const idx = tasks.findIndex(t => t.id === req.params.id);
      if (idx === -1) {
        return res.status(404).json({ success: false, error: 'Tâche introuvable' });
      }
      const updates = req.body;
      delete updates.id;
      delete updates.createdAt;
      tasks[idx] = { ...tasks[idx], ...updates, updatedAt: new Date().toISOString() };
      await dataService.save('tasks', tasks);
      broadcast('tasks', tasks);
      res.json({ success: true, data: tasks[idx] });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /:id — Supprimer une tâche
  router.delete('/:id', async (req, res, next) => {
    try {
      let tasks = await dataService.load('tasks') || [];
      const len = tasks.length;
      tasks = tasks.filter(t => t.id !== req.params.id);
      if (tasks.length === len) {
        return res.status(404).json({ success: false, error: 'Tâche introuvable' });
      }
      await dataService.save('tasks', tasks);
      broadcast('tasks', tasks);
      res.json({ success: true, message: 'Tâche supprimée' });
    } catch (err) {
      next(err);
    }
  });

  // --- Timer Sessions ---

  // GET /timer-sessions — Liste les sessions
  router.get('/timer-sessions', async (req, res, next) => {
    try {
      const sessions = await dataService.load('timerSessions') || [];
      res.json({ success: true, data: sessions });
    } catch (err) {
      next(err);
    }
  });

  // PUT /timer-sessions — Sync bulk
  router.put('/timer-sessions', async (req, res, next) => {
    try {
      await dataService.save('timerSessions', req.body);
      res.json({ success: true, data: req.body });
    } catch (err) {
      next(err);
    }
  });

  // POST /timer-sessions — Enregistrer une session
  router.post('/timer-sessions', async (req, res, next) => {
    try {
      const sessions = await dataService.load('timerSessions') || [];
      const session = {
        id: `ts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        ...req.body,
        createdAt: new Date().toISOString()
      };
      sessions.push(session);
      await dataService.save('timerSessions', sessions);
      res.status(201).json({ success: true, data: session });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
