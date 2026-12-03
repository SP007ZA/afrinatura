'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Trash2, Loader2 } from 'lucide-react';
import { ArchiveToggle } from '@/components/admin/archive-toggle';

export function ReviewActions({ reviewId, status, archived }: { reviewId: string; status: string; archived: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function update(newStatus: 'approved' | 'rejected') {
    setBusy(newStatus);
    await fetch(`/api/admin/products/reviews/${reviewId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    setBusy(null);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm('Delete this review permanently?')) return;
    setBusy('delete');
    await fetch(`/api/admin/products/reviews/${reviewId}`, { method: 'DELETE' });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <ArchiveToggle endpoint={`/api/admin/products/reviews/${reviewId}`} archived={archived} />
      <div className="flex justify-end gap-1">
      {status !== 'approved' && (
        <button onClick={() => update('approved')} disabled={busy !== null}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
          {busy === 'approved' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Approve
        </button>
      )}
      {status !== 'rejected' && (
        <button onClick={() => update('rejected')} disabled={busy !== null}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50">
          {busy === 'rejected' ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />} Reject
        </button>
      )}
      <button onClick={remove} disabled={busy !== null}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
        {busy === 'delete' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
      </button>
      </div>
    </div>
  );
}