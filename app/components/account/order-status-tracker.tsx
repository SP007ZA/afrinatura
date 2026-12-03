'use client';

import { useEffect, useState } from 'react';
import type { OrderStatus } from '@/lib/order-status';
import type { PubSubClient } from '@ably/pubsub-device';

type OrderSnapshot = {
  status: OrderStatus;
  courierTracking: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
};

const PROGRESS_STATUSES: OrderStatus[] = ['pending', 'paid', 'processing', 'shipped', 'delivered'];
const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Awaiting payment',
  paid: 'Payment confirmed',
  processing: 'Preparing your order',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Payment failed',
};

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString('en-ZA') : null;
}

export function OrderStatusTracker({
  orderId,
  initialOrder,
}: {
  orderId: string;
  initialOrder: OrderSnapshot;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [refreshError, setRefreshError] = useState(false);

  useEffect(() => {
    let active = true;
    let refreshing = false;
    let realtime: PubSubClient | undefined;
    let channel: ReturnType<PubSubClient['channels']['get']> | undefined;
    let onOrderUpdate: (() => void) | undefined;

    async function refreshOrder() {
      if (!active || refreshing) return;
      refreshing = true;
      try {
        const response = await fetch(`/api/account/orders/${orderId}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Unable to refresh order status');
        const result: { order: OrderSnapshot } = await response.json();
        if (active) {
          setOrder(result.order);
          setRefreshError(false);
        }
      } catch (error) {
        if (active) {
          setRefreshError(true);
          console.error('Unable to refresh customer order status', error);
        }
      } finally {
        refreshing = false;
      }
    }

    const poll = window.setInterval(() => { void refreshOrder(); }, 30_000);
    const onFocus = () => { void refreshOrder(); };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refreshOrder();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    void import('@ably/pubsub-device').then(async ({ createClient }) => {
      if (!active) return;
      realtime = createClient({
        authUrl: `/api/ably/orders/${orderId}/auth`,
        authMethod: 'POST',
      });
      channel = realtime.channels.get(`order-updates:${orderId}`);
      onOrderUpdate = () => { void refreshOrder(); };
      await channel.subscribe('order-updated', onOrderUpdate);
    }).catch((error) => {
      if (active) console.error('Unable to subscribe to live order updates', error);
    });

    return () => {
      active = false;
      window.clearInterval(poll);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (channel && onOrderUpdate) channel.unsubscribe('order-updated', onOrderUpdate);
      realtime?.close();
    };
  }, [orderId]);

  const terminal = order.status === 'cancelled' || order.status === 'failed';
  const currentStep = PROGRESS_STATUSES.indexOf(order.status);

  return (
    <section className="mt-6 rounded-2xl border border-brand/10 bg-white p-5 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-brand">Order status</h2>
          <p className="mt-1 font-semibold text-stone-800">{STATUS_LABELS[order.status]}</p>
        </div>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand">
          Live updates
        </span>
      </div>

      {terminal ? (
        <p className="mt-5 rounded-lg bg-stone-50 p-4 text-sm text-stone-700">
          This order is {STATUS_LABELS[order.status].toLowerCase()}.
        </p>
      ) : (
        <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {PROGRESS_STATUSES.map((status, index) => {
            const complete = index <= currentStep;
            const date = status === 'pending'
              ? formatDate(order.createdAt)
              : status === 'paid'
                ? formatDate(order.paidAt)
                : status === 'shipped' || status === 'delivered'
                  ? formatDate(order.shippedAt)
                  : null;
            return (
              <li key={status} className="flex items-start gap-2 text-sm sm:block">
                <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  complete ? 'bg-brand text-white' : 'bg-stone-100 text-stone-400'
                }`}>
                  {complete ? '✓' : index + 1}
                </span>
                <span className="sm:mt-2 sm:block">
                  <span className={`block font-medium ${complete ? 'text-brand' : 'text-stone-400'}`}>
                    {STATUS_LABELS[status]}
                  </span>
                  {date && <span className="mt-1 block text-xs text-stone-500">{date}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {order.courierTracking && (
        <p className="mt-5 border-t border-stone-100 pt-4 text-sm text-stone-700">
          Courier tracking number: <strong className="font-mono">{order.courierTracking}</strong>
        </p>
      )}
      {refreshError && (
        <p role="status" className="mt-3 text-xs text-amber-800">
          We couldn’t refresh the latest status just now. We’ll keep trying automatically.
        </p>
      )}
    </section>
  );
}
