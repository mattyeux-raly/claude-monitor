import { Router } from 'express';
import { getAllSessions, getSession } from '../session-store.js';

const router = Router();

router.get('/sessions', (_req, res) => {
  res.json(getAllSessions());
});

router.get('/sessions/:id', (req, res) => {
  const session = getSession(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session introuvable' });
  res.json(session);
});

export default router;
