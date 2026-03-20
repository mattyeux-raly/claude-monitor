import StatsBar from '../components/StatsBar';
import PermissionQueue from '../components/PermissionQueue';
import { useSessionStore } from '../hooks/useStore';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, DollarSign, Cpu } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function DashboardPage() {
  const sessions = useSessionStore((s) => s.sessions);
  const recent = sessions.slice(0, 8);

  return (
    <div className="space-y-6 max-w-6xl">
      <h1 className="text-xl font-bold">Dashboard</h1>

      <StatsBar />

      <div className="grid grid-cols-2 gap-6">
        {/* Permissions en attente */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-400">Permissions en attente</h2>
            <Link to="/permissions" className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1">
              Tout voir <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <PermissionQueue limit={3} />
        </div>

        {/* Sessions recentes */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 mb-3">Sessions recentes</h2>
          <div className="space-y-1">
            {recent.map((s) => {
              return (
                <Link
                  key={s.sessionId}
                  to={`/sessions/${s.sessionId}`}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-colors"
                >
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${s.isWorking ? 'bg-green-400 animate-pulse-dot' : 'bg-red-500'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{s.displayName}</span>
                      <span className="text-xs text-gray-600 truncate">{s.project}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(s.lastActivity), { addSuffix: true, locale: fr })}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Cpu className="w-3 h-3" />
                        {s.model?.split('-').slice(1, 3).join(' ') || '?'}
                      </span>
                    </div>
                  </div>
                  <span className="text-sm font-mono text-emerald-500">
                    ${s.estimatedCostUSD.toFixed(3)}
                  </span>
                </Link>
              );
            })}
            {recent.length === 0 && (
              <div className="text-sm text-gray-500 p-4">Aucune session</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
