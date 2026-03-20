import { useEffect } from 'react';
import { api } from '../lib/api';
import { usePermissionStore } from '../hooks/usePermissions';
import PermissionCard from '../components/PermissionCard';
import { Shield } from 'lucide-react';

export default function PermissionsPage() {
  const pending = usePermissionStore((s) => s.pending);
  const history = usePermissionStore((s) => s.history);

  useEffect(() => {
    api.getPermissions().then((p) => {
      usePermissionStore.getState().setPending(p.pending);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Shield className="w-5 h-5 text-orange-400" />
        <h1 className="text-xl font-bold">Permissions</h1>
      </div>

      {/* Pending */}
      <div>
        <h2 className="text-sm font-semibold text-gray-400 mb-3">
          En attente ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="text-sm text-gray-500 bg-gray-800/30 rounded-lg p-6 text-center">
            Aucune permission en attente
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((req) => (
              <PermissionCard key={req.id} request={req} />
            ))}
          </div>
        )}
      </div>

      {/* History */}
      {history.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-400 mb-3">
            Historique ({history.length})
          </h2>
          <div className="space-y-2">
            {history.map((req) => (
              <PermissionCard key={req.id} request={req} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
