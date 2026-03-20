import { usePermissionStore } from '../hooks/usePermissions';
import PermissionCard from './PermissionCard';
import { Shield } from 'lucide-react';

export default function PermissionQueue({ limit }: { limit?: number }) {
  const pending = usePermissionStore((s) => s.pending);
  const shown = limit ? pending.slice(0, limit) : pending;

  if (shown.length === 0) {
    return (
      <div className="flex items-center gap-2 text-gray-500 text-sm p-4">
        <Shield className="w-4 h-4" />
        Aucune permission en attente
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {shown.map((req) => (
        <PermissionCard key={req.id} request={req} />
      ))}
    </div>
  );
}
