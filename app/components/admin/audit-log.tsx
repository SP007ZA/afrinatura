'use client';

import { useEffect, useState } from 'react';

type AuditEntry = {
  id: string;
  actorEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
};

export function AuditLog() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/audit', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Unable to load activity log.');
        if (active) setLogs(result.logs);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load activity log.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <p className="text-sm text-stone-600">Loading activity…</p>;
  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (!logs.length) return <p className="rounded-lg border border-stone-200 bg-white p-5 text-sm text-stone-600">No staff activity has been recorded.</p>;

  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-stone-50 text-xs uppercase text-stone-500">
          <tr>
            <th className="px-4 py-3">When</th><th className="px-4 py-3">Staff</th>
            <th className="px-4 py-3">Action</th><th className="px-4 py-3">Record</th><th className="px-4 py-3">Details</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((entry) => (
            <tr key={entry.id} className="border-t border-stone-100 align-top">
              <td className="whitespace-nowrap px-4 py-3">{new Date(entry.createdAt).toLocaleString()}</td>
              <td className="px-4 py-3">{entry.actorEmail ?? 'System'}</td>
              <td className="px-4 py-3 capitalize">{entry.action}</td>
              <td className="px-4 py-3">{entry.entity}{entry.entityId ? ` · ${entry.entityId}` : ''}</td>
              <td className="max-w-md break-words px-4 py-3 text-xs text-stone-600">
                {entry.details ? JSON.stringify(entry.details) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
