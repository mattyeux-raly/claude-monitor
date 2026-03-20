import { Router } from 'express';
import { createPermissionRequest, resolvePermission, getPendingPermissions, getPermissionHistory } from '../permission-queue.js';
import { getAllSessions } from '../session-store.js';

const router = Router();

// Hook script POSTs here — long-polls until resolved
// Claude Code hook sends: session_id, tool_name, tool_input, cwd, hook_event_name, transcript_path
router.post('/permission', async (req, res) => {
  try {
    const b = req.body;

    // Log raw body for debugging
    console.log('[permission] Received hook data:', JSON.stringify(b).slice(0, 500));

    // Extract fields - Claude Code uses snake_case
    const sessionId = b.session_id || b.sessionId || '';
    const toolName = b.tool_name || b.toolName || 'unknown';
    const toolInput = b.tool_input || b.toolInput || {};
    const cwd = b.cwd || '';

    // Try to find session name from store using session_id or cwd
    let sessionName = '';
    if (sessionId) {
      const allSessions = getAllSessions();
      const match = allSessions.find(s => s.sessionId === sessionId);
      if (match) sessionName = match.displayName;
    }
    if (!sessionName && cwd) {
      // Try to match by cwd
      const allSessions = getAllSessions();
      const match = allSessions.find(s => s.cwd === cwd && s.isWorking);
      if (match) {
        sessionName = match.displayName;
        if (!sessionId) {
          // Use matched session's ID
        }
      }
    }
    if (!sessionName) {
      // Use cwd folder name as fallback
      sessionName = cwd ? cwd.split(/[\\/]/).filter(Boolean).pop() || 'unknown' : 'unknown';
    }

    const result = await createPermissionRequest({
      sessionId: sessionId || 'auto-' + Date.now(),
      sessionName,
      toolName,
      toolInput,
      cwd,
    });
    res.json(result);
  } catch (err) {
    console.error('[permission] Error:', err);
    res.status(500).json({ error: 'Erreur interne', decision: 'denied' });
  }
});

// Dashboard resolves a pending request
router.post('/permission/:id/resolve', (req, res) => {
  const { decision } = req.body;
  if (!['approved', 'denied'].includes(decision)) {
    return res.status(400).json({ error: 'Decision invalide (approved ou denied)' });
  }

  const ok = resolvePermission(req.params.id, decision);
  if (!ok) return res.status(404).json({ error: 'Permission introuvable ou deja resolue' });
  res.json({ ok: true });
});

// List pending + history
router.get('/permissions', (_req, res) => {
  res.json({
    pending: getPendingPermissions(),
    history: getPermissionHistory(),
  });
});

export default router;
