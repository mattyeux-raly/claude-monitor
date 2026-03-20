import { User, Bot, Terminal, FileText, AlertCircle } from 'lucide-react';
import type { ParsedMessage } from '../lib/types';

const TYPE_STYLES: Record<string, { border: string; icon: typeof User; iconColor: string }> = {
  user: { border: 'border-l-blue-500', icon: User, iconColor: 'text-blue-400' },
  assistant: { border: 'border-l-gray-500', icon: Bot, iconColor: 'text-gray-400' },
  tool_use: { border: 'border-l-yellow-500', icon: Terminal, iconColor: 'text-yellow-400' },
  tool_result: { border: 'border-l-emerald-500', icon: FileText, iconColor: 'text-emerald-400' },
  system: { border: 'border-l-gray-700', icon: AlertCircle, iconColor: 'text-gray-600' },
};

export default function MessageLine({ message }: { message: ParsedMessage }) {
  const style = TYPE_STYLES[message.type] ?? TYPE_STYLES.system;
  const Icon = style.icon;

  return (
    <div className={`border-l-2 ${style.border} pl-3 py-2 hover:bg-gray-800/30 transition-colors`}>
      <div className="flex items-center gap-2">
        <Icon className={`w-3.5 h-3.5 ${style.iconColor}`} />
        <span className="text-xs text-gray-500">
          {message.timestamp ? new Date(message.timestamp).toLocaleTimeString('fr-FR') : ''}
        </span>
        {message.toolName && (
          <span className="px-1.5 py-0.5 text-xs bg-gray-800 rounded text-yellow-300 font-mono">
            {message.toolName}
          </span>
        )}
        {message.costUSD != null && message.costUSD > 0 && (
          <span className="text-xs text-emerald-600 font-mono ml-auto">
            ${message.costUSD.toFixed(4)}
          </span>
        )}
        {message.isError && (
          <span className="px-1.5 py-0.5 text-xs bg-red-500/10 rounded text-red-400">erreur</span>
        )}
      </div>
      <div className="mt-1 text-sm text-gray-300 font-mono whitespace-pre-wrap break-all leading-relaxed">
        {message.content}
      </div>
    </div>
  );
}
