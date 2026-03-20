import type { LightSession, ParsedSession, PermissionRequest, AggregateStats } from './types';

const BASE = '/api';

async function fetchJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, init);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const api = {
  getSessions: () => fetchJSON<LightSession[]>('/sessions'),
  getSession: (id: string) => fetchJSON<ParsedSession>(`/sessions/${id}`),
  getStats: () => fetchJSON<AggregateStats>('/stats'),
  getPermissions: () => fetchJSON<{ pending: PermissionRequest[]; history: PermissionRequest[] }>('/permissions'),
  resolvePermission: (id: string, decision: 'approved' | 'denied') =>
    fetchJSON<{ ok: boolean }>(`/permission/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    }),
};
