'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Card } from '@/components/ui/card';
import type { AdminNotification } from '@/lib/queries/admin-notifications';

const responseSchema = z.object({
  counts: z.object({
    orders: z.number().int().nonnegative(),
    reviews: z.number().int().nonnegative(),
    enquiries: z.number().int().nonnegative(),
  }),
  notifications: z.array(z.object({
    id: z.string(),
    kind: z.enum(['order', 'review', 'enquiry']),
    title: z.string(),
    detail: z.string(),
    createdAt: z.string().datetime(),
    href: z.string(),
  })),
});

type DashboardNotificationData = z.infer<typeof responseSchema>;

const categories = [
  { key: 'orders', label: 'Orders to review', href: '/admin/orders', color: 'text-emerald-800' },
  { key: 'reviews', label: 'Reviews to moderate', href: '/admin/reviews?status=pending', color: 'text-amber-700' },
  { key: 'enquiries', label: 'New enquiries', href: '/admin/enquiries?status=new', color: 'text-blue-700' },
] as const;

export function DashboardNotifications({ initial }: { initial: DashboardNotificationData }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(initial);
    setError('');
  }, [initial]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/notifications', { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to refresh dashboard notifications.');
      const parsed = responseSchema.safeParse(await response.json());
      if (!parsed.success) throw new Error('Dashboard notifications returned invalid data.');
      setData(parsed.data);
      setError('');
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to refresh dashboard notifications.');
    }
  }, []);

  useEffect(() => {
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const attentionCount = data.counts.orders + data.counts.reviews + data.counts.enquiries;

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Notifications</h2>
          <p className="mt-1 text-sm text-stone-500">New orders, reviews, and enquiries that need attention.</p>
        </div>
        <span aria-live="polite" className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
          {attentionCount} to review
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {categories.map((category) => (
          <Link key={category.key} href={category.href}
            className="rounded-lg border border-stone-200 p-4 transition hover:border-emerald-300 hover:bg-stone-50">
            <p className="text-sm text-stone-600">{category.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${category.color}`}>{data.counts[category.key]}</p>
          </Link>
        ))}
      </div>

      {data.notifications.length ? (
        <ul className="divide-y divide-stone-100">
          {data.notifications.map((notification: AdminNotification) => (
            <li key={`${notification.kind}-${notification.id}`}>
              <Link href={notification.href}
                className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-emerald-900">
                <span>
                  <span className="block text-sm font-medium">{notification.title}</span>
                  <span className="mt-0.5 block text-xs text-stone-500">{notification.detail}</span>
                </span>
                <time dateTime={notification.createdAt} className="text-xs text-stone-500">
                  {new Date(notification.createdAt).toLocaleString('en-ZA')}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">You&apos;re all caught up.</p>
      )}
      {error && <p role="status" className="text-xs text-amber-700">{error}</p>}
    </Card>
  );
}
