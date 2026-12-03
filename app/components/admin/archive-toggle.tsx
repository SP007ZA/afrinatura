'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Loader2, RotateCcw } from 'lucide-react';

export function ArchiveToggle({
  endpoint,
  archived,
}: {
  endpoint: string;
  archived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggleArchive() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: !archived }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Unable to update archive status.');
      }
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update archive status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="text-right">
      <button type="button" onClick={toggleArchive} disabled={busy}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50">
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : archived ? <RotateCcw className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
        {archived ? 'Restore' : 'Archive'}
      </button>
      {error && <p role="alert" className="mt-1 max-w-48 text-xs text-red-700">{error}</p>}
    </div>
  );
}
