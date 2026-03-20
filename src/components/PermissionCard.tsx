import { useState } from 'react';
import { Check, X, Clock, Terminal, FileEdit, Search, FolderOpen, Globe, Zap } from 'lucide-react';
import { api } from '../lib/api';
import type { PermissionRequest } from '../lib/types';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

const TOOL_ICONS: Record<string, typeof Terminal> = {
  Bash: Terminal,
  Edit: FileEdit,
  Write: FileEdit,
  Read: FileEdit,
  Grep: Search,
  Glob: Search,
  WebFetch: Globe,
  WebSearch: Globe,
  Agent: Zap,
};

export default function PermissionCard({ request }: { request: PermissionRequest }) {
  const [loading, setLoading] = useState<'approved' | 'denied' | null>(null);

  const handleResolve = async (decision: 'approved' | 'denied') => {
    setLoading(decision);
    try {
      await api.resolvePermission(request.id, decision);
    } catch {
      setLoading(null);
    }
  };

  const Icon = TOOL_ICONS[request.toolName] ?? Terminal;
  const isPending = request.status === 'pending';
  const summary = summarizeInput(request.toolName, request.toolInput);

  return (
    <div
      className={`border rounded-lg p-4 fade-in transition-all ${
        isPending
          ? 'border-orange-500/40 bg-orange-500/5 shadow-lg shadow-orange-500/5'
          : 'border-gray-800 bg-gray-900/50 opacity-60'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className={`mt-0.5 p-2 rounded-md ${isPending ? 'bg-orange-500/15' : 'bg-gray-800'}`}>
            <Icon className={`w-5 h-5 ${isPending ? 'text-orange-400' : 'text-gray-500'}`} />
          </div>
          <div className="min-w-0 flex-1">
            {/* Tool name + session */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm text-orange-300">{request.toolName}</span>
              <span className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded">
                {request.sessionName}
              </span>
            </div>

            {/* Command / action details */}
            {summary && (
              <div className="mt-2 text-xs font-mono bg-gray-900 border border-gray-800 rounded-md px-3 py-2 max-w-2xl overflow-x-auto whitespace-pre-wrap text-gray-200 leading-relaxed">
                {summary}
              </div>
            )}

            {/* CWD */}
            {request.cwd && (
              <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-500">
                <FolderOpen className="w-3 h-3 shrink-0" />
                <span className="truncate">{request.cwd}</span>
              </div>
            )}

            {/* Timestamp */}
            <div className="flex items-center gap-1.5 mt-1.5 text-xs text-gray-600">
              <Clock className="w-3 h-3" />
              {formatDistanceToNow(new Date(request.receivedAt), { addSuffix: true, locale: fr })}
            </div>
          </div>
        </div>

        {isPending && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => handleResolve('approved')}
              disabled={loading !== null}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium bg-green-600 hover:bg-green-500 text-white disabled:opacity-50 transition-colors"
            >
              <Check className="w-4 h-4" />
              {loading === 'approved' ? '...' : 'Approuver'}
            </button>
            <button
              onClick={() => handleResolve('denied')}
              disabled={loading !== null}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 transition-colors"
            >
              <X className="w-4 h-4" />
              {loading === 'denied' ? '...' : 'Refuser'}
            </button>
          </div>
        )}

        {!isPending && (
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              request.status === 'approved'
                ? 'bg-green-500/10 text-green-400'
                : request.status === 'denied'
                  ? 'bg-red-500/10 text-red-400'
                  : 'bg-gray-500/10 text-gray-400'
            }`}
          >
            {request.status === 'approved' ? 'Approuve' : request.status === 'denied' ? 'Refuse' : 'Expire'}
          </span>
        )}
      </div>
    </div>
  );
}

function summarizeInput(tool: string, input: Record<string, unknown>): string {
  if (!input || Object.keys(input).length === 0) return '';

  if (tool === 'Bash') {
    const cmd = (input.command as string) ?? '';
    const desc = (input.description as string) ?? '';
    return desc ? `${desc}\n$ ${cmd}` : `$ ${cmd}`;
  }
  if (tool === 'Edit' || tool === 'Write' || tool === 'Read') {
    const fp = (input.file_path as string) ?? '';
    if (tool === 'Edit') {
      const old = (input.old_string as string) ?? '';
      const nw = (input.new_string as string) ?? '';
      if (old || nw) return `${fp}\n- ${old.slice(0, 100)}\n+ ${nw.slice(0, 100)}`;
    }
    return fp;
  }
  if (tool === 'Grep') return `grep "${input.pattern ?? ''}" ${input.path ? `in ${input.path}` : ''}`;
  if (tool === 'Glob') return `glob "${input.pattern ?? ''}" ${input.path ? `in ${input.path}` : ''}`;

  // Generic: show all fields nicely
  const lines = Object.entries(input).map(([k, v]) => {
    const val = typeof v === 'string' ? v : JSON.stringify(v);
    return `${k}: ${val.length > 150 ? val.slice(0, 150) + '...' : val}`;
  });
  return lines.join('\n');
}
