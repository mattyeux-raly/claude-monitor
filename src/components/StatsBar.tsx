import { useSessionStore } from '../hooks/useStore';
import { usePermissionStore } from '../hooks/usePermissions';
import { Activity, DollarSign, Zap, Shield, Hash } from 'lucide-react';

export default function StatsBar() {
  const stats = useSessionStore((s) => s.stats);
  const pendingCount = usePermissionStore((s) => s.pending.length);

  if (!stats) return null;

  const cards = [
    {
      label: 'Sessions',
      value: stats.totalSessions.toString(),
      sub: `${stats.activeSessions} actives`,
      icon: Activity,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Cout total',
      value: `$${stats.totalCostUSD.toFixed(2)}`,
      sub: 'USD',
      icon: DollarSign,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Tokens',
      value: formatTokens(stats.totalInputTokens + stats.totalOutputTokens),
      sub: `${formatTokens(stats.totalInputTokens)} in / ${formatTokens(stats.totalOutputTokens)} out`,
      icon: Zap,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10',
    },
    {
      label: 'Permissions',
      value: pendingCount.toString(),
      sub: 'en attente',
      icon: Shield,
      color: pendingCount > 0 ? 'text-red-400' : 'text-gray-400',
      bgColor: pendingCount > 0 ? 'bg-red-500/10' : 'bg-gray-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className={`${c.bgColor} rounded-lg p-4 border border-gray-800`}>
          <div className="flex items-center gap-2 mb-2">
            <c.icon className={`w-4 h-4 ${c.color}`} />
            <span className="text-xs text-gray-400">{c.label}</span>
          </div>
          <div className="text-2xl font-bold">{c.value}</div>
          <div className="text-xs text-gray-500 mt-1">{c.sub}</div>
        </div>
      ))}
    </div>
  );
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}
