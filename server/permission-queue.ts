import { v4 as uuidv4 } from 'uuid';
import { broadcast } from './ws-hub.js';
import type { PermissionRequest } from '../src/lib/types.js';

interface PendingEntry {
  request: PermissionRequest;
  resolve: (decision: 'approved' | 'denied') => void;
  timer: ReturnType<typeof setTimeout>;
}

const pending = new Map<string, PendingEntry>();
const history: PermissionRequest[] = [];

const TIMEOUT_MS = 120_000;

export function createPermissionRequest(body: {
  sessionId?: string;
  sessionName?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  cwd?: string;
}): Promise<{ decision: 'approved' | 'denied' }> {
  const id = uuidv4();
  const request: PermissionRequest = {
    id,
    receivedAt: new Date().toISOString(),
    sessionId: body.sessionId ?? 'unknown',
    sessionName: body.sessionName ?? 'unknown',
    toolName: body.toolName ?? 'unknown',
    toolInput: body.toolInput ?? {},
    cwd: body.cwd ?? '',
    status: 'pending',
  };

  return new Promise<{ decision: 'approved' | 'denied' }>((resolve) => {
    const timer = setTimeout(() => {
      const entry = pending.get(id);
      if (entry) {
        entry.request.status = 'timeout';
        entry.request.resolvedAt = new Date().toISOString();
        history.push(entry.request);
        pending.delete(id);
        broadcast({ type: 'permission:resolved', id, decision: 'timeout' });
        resolve({ decision: 'denied' });
      }
    }, TIMEOUT_MS);

    pending.set(id, { request, resolve: (d) => resolve({ decision: d }), timer });
    broadcast({ type: 'permission:new', request });
  });
}

export function resolvePermission(id: string, decision: 'approved' | 'denied'): boolean {
  const entry = pending.get(id);
  if (!entry) return false;

  clearTimeout(entry.timer);
  entry.request.status = decision;
  entry.request.resolvedAt = new Date().toISOString();
  history.push(entry.request);
  pending.delete(id);

  entry.resolve(decision);
  broadcast({ type: 'permission:resolved', id, decision });
  return true;
}

export function getPendingPermissions(): PermissionRequest[] {
  return [...pending.values()].map((e) => e.request);
}

export function getPermissionHistory(): PermissionRequest[] {
  return [...history].reverse().slice(0, 50);
}

export function getPendingCount(): number {
  return pending.size;
}
