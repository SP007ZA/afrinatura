'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

const STATUSES = ['pending','paid','processing','shipped','delivered','cancelled','failed'] as const;

export function OrderStatusForm({
  orderId, currentStatus, currentTracking, currentNotes,
}: { orderId: string; currentStatus: string; currentTracking: string | null; currentNotes: string | null }) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [tracking, setTracking] = useState(currentTracking ?? '');
  const [notes, setNotes] = useState(currentNotes ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (dirty) return;
    setStatus(currentStatus);
    setTracking(currentTracking ?? '');
    setNotes(currentNotes ?? '');
  }, [currentNotes, currentStatus, currentTracking, dirty]);

  async function save() {
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, courierTracking: tracking || null, notes: notes || null }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Unable to update this order.');
      }
      setSaved(true);
      setDirty(false);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update this order.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-stone-600 mb-1">Status</label>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setDirty(true); }}
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm bg-white">
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-stone-600 mb-1">Courier tracking number</label>
        <input value={tracking} onChange={(e) => { setTracking(e.target.value); setDirty(true); }}
          placeholder="Waybill or tracking number"
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono" />
      </div>
      <div>
        <label className="block text-xs font-medium text-stone-600 mb-1">Internal notes</label>
        <textarea value={notes} onChange={(e) => { setNotes(e.target.value); setDirty(true); }} rows={3}
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
      </div>
      <button type="button" onClick={save} disabled={busy}
        className="inline-flex items-center gap-2 rounded-md bg-emerald-900 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        {busy ? 'Saving…' : saved ? 'Saved ✓' : 'Update order'}
      </button>
    </div>
  );
}