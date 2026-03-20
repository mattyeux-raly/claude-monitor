import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { ParsedMessage } from '../lib/types';

interface Props {
  messages: ParsedMessage[];
}

export default function CostChart({ messages }: Props) {
  // Build cumulative cost data
  let cumCost = 0;
  let cumTokens = 0;
  const data = messages
    .filter((m) => m.costUSD != null && m.costUSD > 0)
    .map((m) => {
      cumCost += m.costUSD ?? 0;
      cumTokens += (m.inputTokens ?? 0) + (m.outputTokens ?? 0);
      return {
        time: m.timestamp ? new Date(m.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
        cout: parseFloat(cumCost.toFixed(4)),
        tokens: cumTokens,
      };
    });

  if (data.length < 2) {
    return <div className="text-sm text-gray-500 p-4">Pas assez de donnees pour le graphique</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 11 }} />
        <YAxis yAxisId="cost" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
        <YAxis yAxisId="tokens" orientation="right" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
        <Tooltip
          contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '8px' }}
          labelStyle={{ color: '#9ca3af' }}
        />
        <Line yAxisId="cost" type="monotone" dataKey="cout" stroke="#10b981" strokeWidth={2} dot={false} name="Cout ($)" />
        <Line yAxisId="tokens" type="monotone" dataKey="tokens" stroke="#f97316" strokeWidth={2} dot={false} name="Tokens" />
      </LineChart>
    </ResponsiveContainer>
  );
}
