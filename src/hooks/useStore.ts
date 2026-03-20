import { create } from 'zustand';
import type { LightSession, AggregateStats } from '../lib/types';

interface SessionStore {
  sessions: LightSession[];
  stats: AggregateStats | null;
  setSessions: (sessions: LightSession[]) => void;
  addSession: (session: LightSession) => void;
  updateSession: (id: string, session: LightSession) => void;
  setStats: (stats: AggregateStats) => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  sessions: [],
  stats: null,
  setSessions: (sessions) => set({ sessions }),
  addSession: (session) =>
    set((state) => ({ sessions: [session, ...state.sessions] })),
  updateSession: (id, session) =>
    set((state) => ({
      sessions: state.sessions.map((s) => (s.sessionId === id ? session : s)),
    })),
  setStats: (stats) => set({ stats }),
}));

// Hidden sessions store (persisted in localStorage)
const HIDDEN_KEY = 'claude-monitor-hidden-sessions';
function loadHidden(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')); }
  catch { return new Set(); }
}
function saveHidden(ids: Set<string>) {
  localStorage.setItem(HIDDEN_KEY, JSON.stringify([...ids]));
}

interface HiddenStore {
  hiddenIds: Set<string>;
  hide: (id: string) => void;
  show: (id: string) => void;
  showAll: () => void;
  isHidden: (id: string) => boolean;
}

export const useHiddenStore = create<HiddenStore>((set, get) => ({
  hiddenIds: loadHidden(),
  hide: (id) => set((s) => { const n = new Set(s.hiddenIds); n.add(id); saveHidden(n); return { hiddenIds: n }; }),
  show: (id) => set((s) => { const n = new Set(s.hiddenIds); n.delete(id); saveHidden(n); return { hiddenIds: n }; }),
  showAll: () => { saveHidden(new Set()); set({ hiddenIds: new Set() }); },
  isHidden: (id) => get().hiddenIds.has(id),
}));
