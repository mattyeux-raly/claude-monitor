import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSessionStore, useHiddenStore } from '../hooks/useStore';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Circle, FolderGit2, X, Eye, ChevronDown, ChevronRight } from 'lucide-react';

export default function SessionList() {
  const sessions = useSessionStore((s) => s.sessions);
  const location = useLocation();
  const hiddenIds = useHiddenStore((s) => s.hiddenIds);
  const hide = useHiddenStore((s) => s.hide);
  const showAll = useHiddenStore((s) => s.showAll);
  const [showInactive, setShowInactive] = useState(false);

  const visible = sessions.filter((s) => !hiddenIds.has(s.sessionId));
  const hiddenCount = sessions.length - visible.length;
  const active = visible.filter((s) => s.isWorking);
  const inactive = visible.filter((s) => !s.isWorking);

  if (sessions.length === 0) {
    return (
      <div className="p-4 text-gray-500 text-sm">
        Aucune session trouvee
      </div>
    );
  }

  return (
    <div className="py-2">
      {/* Active sessions - always shown */}
      <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Circle className="w-2 h-2 text-green-400 fill-green-400" />
          Actives ({active.length})
        </span>
        {hiddenCount > 0 && (
          <button
            onClick={showAll}
            className="flex items-center gap-1 text-[10px] text-gray-600 hover:text-gray-300 transition-colors normal-case"
            title="Restaurer toutes les sessions masquées"
          >
            <Eye className="w-3 h-3" />
            {hiddenCount}
          </button>
        )}
      </div>
      {active.length === 0 && (
        <div className="px-4 py-2 text-xs text-gray-600">Aucune session active</div>
      )}
      {active.map((s) => (
        <SessionRow key={s.sessionId} s={s} selected={location.pathname === `/sessions/${s.sessionId}`} hide={hide} />
      ))}

      {/* Inactive sessions - collapsible */}
      {inactive.length > 0 && (
        <>
          <button
            onClick={() => setShowInactive(!showInactive)}
            className="w-full px-3 py-2 mt-1 text-xs font-medium text-gray-600 uppercase tracking-wider flex items-center gap-1.5 hover:text-gray-400 transition-colors"
          >
            {showInactive ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <Circle className="w-2 h-2 text-gray-600 fill-gray-600" />
            Inactives ({inactive.length})
          </button>
          {showInactive && inactive.map((s) => (
            <SessionRow key={s.sessionId} s={s} selected={location.pathname === `/sessions/${s.sessionId}`} hide={hide} />
          ))}
        </>
      )}
    </div>
  );
}

function SessionRow({ s, selected, hide }: { s: any; selected: boolean; hide: (id: string) => void }) {
  return (
    <div
      className={`group relative block mx-1 rounded-md transition-colors ${
        selected ? 'bg-gray-800' : 'hover:bg-gray-800/50'
      }`}
    >
      <button
        onClick={(e) => { e.stopPropagation(); hide(s.sessionId); }}
        className="absolute top-1.5 right-1.5 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-700 text-gray-500 hover:text-red-400 transition-all z-10"
        title="Masquer cette session"
      >
        <X className="w-3 h-3" />
      </button>
      <Link
        to={`/sessions/${s.sessionId}`}
        className="block px-3 py-2"
      >
        <div className="flex items-center gap-2">
          <Circle
            className={`w-2 h-2 shrink-0 ${s.isWorking ? 'text-green-400 fill-green-400 animate-pulse-dot' : 'text-red-500 fill-red-500'}`}
          />
          <span className="text-sm font-medium truncate pr-4">{s.displayName}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-1 ml-4">
          <FolderGit2 className="w-3 h-3 text-gray-500" />
          <span className="text-xs text-gray-500 truncate">{s.project}</span>
        </div>
        <div className="flex items-center justify-between mt-1 ml-4">
          <span className="text-xs text-gray-600">
            {s.lastActivity
              ? formatDistanceToNow(new Date(s.lastActivity), { addSuffix: true, locale: fr })
              : '—'}
          </span>
          <span className="text-xs text-emerald-500 font-mono">
            ${s.estimatedCostUSD.toFixed(3)}
          </span>
        </div>
      </Link>
    </div>
  );
}
