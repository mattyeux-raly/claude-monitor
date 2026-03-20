import { create } from 'zustand';
import type { PermissionRequest } from '../lib/types';

interface PermissionStore {
  pending: PermissionRequest[];
  history: PermissionRequest[];
  setPending: (pending: PermissionRequest[]) => void;
  addPermission: (req: PermissionRequest) => void;
  resolvePermission: (id: string, decision: string) => void;
}

export const usePermissionStore = create<PermissionStore>((set) => ({
  pending: [],
  history: [],
  setPending: (pending) => set({ pending }),
  addPermission: (req) =>
    set((state) => ({ pending: [req, ...state.pending] })),
  resolvePermission: (id, decision) =>
    set((state) => {
      const resolved = state.pending.find((p) => p.id === id);
      return {
        pending: state.pending.filter((p) => p.id !== id),
        history: resolved
          ? [{ ...resolved, status: decision as PermissionRequest['status'], resolvedAt: new Date().toISOString() }, ...state.history]
          : state.history,
      };
    }),
}));
