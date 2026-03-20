import { useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { api } from '../lib/api';
import { send } from '../lib/ws-client';
import MessageLine from '../components/MessageLine';
import CostChart from '../components/CostChart';
import type { ParsedSession } from '../lib/types';
import { DollarSign, Zap, Clock, FolderGit2, GitBranch, Wrench, FileCode } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

type Tab = 'journal' | 'outils' | 'fichiers' | 'cout';

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<ParsedSession | null>(null);
  const [tab, setTab] = useState<Tab>('journal');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    api.getSession(id).then(setSession).catch(() => {});
    send({ type: 'subscribe:session', sessionId: id });
    return () => {
      send({ type: 'unsubscribe:session', sessionId: id });
    };
  }, [id]);

  // Refresh periodically
  useEffect(() => {
    if (!id) return;
    const interval = setInterval(() => {
      api.getSession(id).then(setSession).catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [id]);

  // Auto-scroll log
  useEffect(() => {
    if (tab === 'journal' && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [session?.messages.length, tab]);

  if (!session) {
    return <div className="text-gray-500">Chargement...</div>;
  }

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${session.isWorking ? 'bg-green-400 animate-pulse-dot' : 'bg-red-500'}`} />
          <h1 className="text-xl font-bold">{session.displayName}</h1>
          <span className={`px-2 py-0.5 text-xs rounded font-medium ${session.isWorking ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
            {session.isWorking ? 'En cours' : 'Inactive'}
          </span>
          <span className="px-2 py-0.5 text-xs bg-gray-800 rounded text-gray-400 font-mono">
            {session.model || '?'}
          </span>
        </div>
        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
          <span className="flex items-center gap-1"><FolderGit2 className="w-3 h-3" />{session.project}</span>
          {session.gitBranch && <span className="flex items-center gap-1"><GitBranch className="w-3 h-3" />{session.gitBranch}</span>}
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{session.startTime ? format(new Date(session.startTime), 'dd/MM HH:mm', { locale: fr }) : '—'}</span>
        </div>
      </div>

      {/* Stat pills */}
      <div className="flex gap-3">
        <Pill icon={DollarSign} label="Cout" value={`$${session.estimatedCostUSD.toFixed(3)}`} color="text-emerald-400" />
        <Pill icon={Zap} label="Tokens" value={`${formatTokens(session.totalInputTokens + session.totalOutputTokens)}`} color="text-orange-400" />
        <Pill icon={Wrench} label="Outils" value={Object.values(session.toolsUsed).reduce((a, b) => a + b, 0).toString()} color="text-yellow-400" />
        <Pill icon={FileCode} label="Fichiers" value={session.filesModified.length.toString()} color="text-blue-400" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-800">
        {(['journal', 'outils', 'fichiers', 'cout'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t ? 'border-orange-400 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'journal' && (
        <div ref={logRef} className="space-y-1 max-h-[60vh] overflow-y-auto pr-2">
          {session.messages.map((m, i) => (
            <MessageLine key={`${m.uuid}-${i}`} message={m} />
          ))}
          {session.messages.length === 0 && <div className="text-sm text-gray-500">Aucun message</div>}
        </div>
      )}

      {tab === 'outils' && (
        <div className="space-y-2">
          {Object.entries(session.toolsUsed)
            .sort(([, a], [, b]) => b - a)
            .map(([name, count]) => (
              <div key={name} className="flex items-center gap-3 p-2 rounded bg-gray-800/50">
                <span className="text-sm font-mono text-yellow-300 w-24">{name}</span>
                <div className="flex-1 bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-yellow-500 h-2 rounded-full"
                    style={{ width: `${Math.min(100, (count / Math.max(...Object.values(session.toolsUsed))) * 100)}%` }}
                  />
                </div>
                <span className="text-sm text-gray-400 w-8 text-right">{count}</span>
              </div>
            ))}
          {Object.keys(session.toolsUsed).length === 0 && <div className="text-sm text-gray-500">Aucun outil utilise</div>}
        </div>
      )}

      {tab === 'fichiers' && (
        <div className="space-y-1">
          {session.filesModified.map((f) => (
            <div key={f} className="text-sm font-mono text-gray-300 p-2 rounded hover:bg-gray-800/50">
              {f}
            </div>
          ))}
          {session.filesModified.length === 0 && <div className="text-sm text-gray-500">Aucun fichier modifie</div>}
        </div>
      )}

      {tab === 'cout' && <CostChart messages={session.messages} />}
    </div>
  );
}

function Pill({ icon: Icon, label, value, color }: { icon: typeof DollarSign; label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-gray-800/50 border border-gray-800">
      <Icon className={`w-3.5 h-3.5 ${color}`} />
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}
