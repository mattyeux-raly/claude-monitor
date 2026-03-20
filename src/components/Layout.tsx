import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Shield, Monitor, Building2 } from 'lucide-react';
import { usePermissionStore } from '../hooks/usePermissions';
import SessionList from './SessionList';
import type { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const pendingCount = usePermissionStore((s) => s.pending.length);

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-gray-100">
      {/* Top bar */}
      <header className="h-12 border-b border-gray-800 flex items-center px-4 gap-4 shrink-0">
        <Monitor className="w-5 h-5 text-orange-400" />
        <span className="font-semibold text-sm">Claude Monitor</span>
        <nav className="flex gap-1 ml-6">
          <NavLink to="/" active={location.pathname === '/'}>
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </NavLink>
          <NavLink to="/office" active={location.pathname === '/office'}>
            <Building2 className="w-4 h-4" />
            Bureau
          </NavLink>
          <NavLink to="/permissions" active={location.pathname === '/permissions'}>
            <Shield className="w-4 h-4" />
            Permissions
            {pendingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full font-bold">
                {pendingCount}
              </span>
            )}
          </NavLink>
        </nav>
      </header>

      {/* Permission alert banner */}
      {pendingCount > 0 && (
        <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-2 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse-dot" />
          <span className="text-sm text-red-300">
            {pendingCount} permission{pendingCount > 1 ? 's' : ''} en attente d'approbation
          </span>
          <Link to="/permissions" className="ml-auto text-xs text-red-400 hover:text-red-300 underline">
            Voir
          </Link>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 border-r border-gray-800 overflow-y-auto shrink-0">
          <SessionList />
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NavLink({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
        active ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
      }`}
    >
      {children}
    </Link>
  );
}
