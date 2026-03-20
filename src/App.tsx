import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import OfficePage from './pages/OfficePage';
import SessionPage from './pages/SessionPage';
import PermissionsPage from './pages/PermissionsPage';
import { useWebSocket } from './hooks/useWebSocket';
import { api } from './lib/api';
import { useSessionStore } from './hooks/useStore';
import { usePermissionStore } from './hooks/usePermissions';

export default function App() {
  useWebSocket();

  // Initial data fetch
  useEffect(() => {
    api.getSessions().then((s) => useSessionStore.getState().setSessions(s)).catch(() => {});
    api.getStats().then((s) => useSessionStore.getState().setStats(s)).catch(() => {});
    api.getPermissions().then((p) => usePermissionStore.getState().setPending(p.pending)).catch(() => {});
  }, []);

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/office" element={<OfficePage />} />
        <Route path="/sessions/:id" element={<SessionPage />} />
        <Route path="/permissions" element={<PermissionsPage />} />
      </Routes>
    </Layout>
  );
}
