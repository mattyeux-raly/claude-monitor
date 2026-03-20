import { Router } from 'express';
import { getStats } from '../session-store.js';
import { getPendingCount } from '../permission-queue.js';

const router = Router();

router.get('/stats', (_req, res) => {
  const stats = getStats();
  stats.pendingPermissions = getPendingCount();
  res.json(stats);
});

export default router;
