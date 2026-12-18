'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, RotateCcw } from 'lucide-react';
import { notifyCartUpdated } from '@/lib/client/cart-events';

type SkippedItem = { name: string; reason: string };

export function ReorderButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [skipped, setSkipped] = useState<SkippedItem[]>([]);

  async function reorder() {
    setLoading(true);
    setMessage('');
    setError('');
    setSkipped([]);
    try {
      const response = await fetch(`/api/account/orders/${orderId}/reorder`, {
        method: 'POST',
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          typeof data?.error === 'string'
            ? data.error
            : 'Unable to add items to your cart.',
        );
        return;
      }

      const added = typeof data?.added === 'number' ? data.added : 0;
      const sk: SkippedItem[] = Array.isArray(data?.skipped) ? data.skipped : [];

      if (added > 0) {
        notifyCartUpdated();
        setMessage(`${added} item${added === 1 ? '' : 's'} added to your cart.`);
      } else {
        setError('None of the items from this order are currently available.');
      }
      setSkipped(sk);
    } catch {
      setError('Unable to reach the store. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={reorder}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
        {loading ? 'Adding…' : 'Buy again'}
      </button>

      {message && (
        <p role="status" className="text-sm font-semibold text-brand">
          {message}{' '}
          <Link href="/cart" className="underline underline-offset-2 hover:text-brand-dark">
            View cart
          </Link>
        </p>
      )}
      {error && (
        <p role="status" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {skipped.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">Some items couldn&apos;t be fully added:</p>
          <ul className="mt-1 list-disc pl-5">
            {skipped.map((s, i) => (
              <li key={i}>
                {s.name} — {s.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}