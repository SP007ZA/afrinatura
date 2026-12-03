import Link from 'next/link';
import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { ArchiveToggle } from '@/components/admin/archive-toggle';
import { ORDER_STATUSES } from '@/lib/order-status';
import { rands } from '@/lib/utils';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const FILTERS = ['all', ...ORDER_STATUSES] as const;

function statusStyle(status: string) {
  if (status === 'paid' || status === 'delivered') return 'bg-emerald-100 text-emerald-800';
  if (status === 'cancelled' || status === 'failed') return 'bg-red-100 text-red-800';
  if (status === 'shipped') return 'bg-blue-100 text-blue-800';
  return 'bg-amber-100 text-amber-800';
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: { status?: string; archived?: string } }) {
  await requirePagePermission('orders.read');
  const current = FILTERS.find((filter) => filter === searchParams.status) ?? 'all';
  const archived = searchParams.archived === 'true';
  const rows = await db.select().from(orders)
    .where(and(
      current === 'all' ? undefined : eq(orders.status, current),
      archived ? isNotNull(orders.archivedAt) : isNull(orders.archivedAt),
    ))
    .orderBy(desc(orders.createdAt))
    .limit(200);
  const hrefFor = (status: string, showArchived = archived) => {
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    if (showArchived) params.set('archived', 'true');
    const query = params.toString();
    return query ? `/admin/orders?${query}` : '/admin/orders';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-stone-500">{rows.length} {archived ? 'archived' : current === 'all' ? 'recent' : current} orders</p>
      </div>

      <nav aria-label="Filter orders" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link key={filter} href={hrefFor(filter)}
            aria-current={current === filter ? 'page' : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium capitalize ${
              current === filter
                ? 'border-emerald-900 bg-emerald-900 text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}>
            {filter}
          </Link>
        ))}
      </nav>
      <nav aria-label="Order archive" className="flex gap-2">
        {[false, true].map((showArchived) => (
          <Link key={String(showArchived)} href={hrefFor(current, showArchived)}
            aria-current={archived === showArchived ? 'page' : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              archived === showArchived
                ? 'border-stone-700 bg-stone-700 text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}>
            {showArchived ? 'Archived' : 'Active'}
          </Link>
        ))}
      </nav>

      <div className="space-y-3 md:hidden">
        {rows.map((order) => (
          <Card key={order.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
                <p className="mt-1 text-xs text-stone-500">{new Date(order.createdAt).toLocaleString('en-ZA')}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(order.status)}`}>{order.status}</span>
            </div>
            <div>
              <p className="font-medium text-stone-900">{order.customerName}</p>
              <p className="break-all text-sm text-stone-500">{order.email}</p>
            </div>
            <div className="flex items-center justify-between border-t border-stone-100 pt-3">
              <strong className="tabular-nums">{rands(order.totalCents)}</strong>
              <div className="flex items-center gap-2">
                <Link href={`/admin/orders/${order.id}`} className="text-sm font-semibold text-emerald-800 hover:underline">View order</Link>
                {(archived || order.status === 'delivered') && (
                  <ArchiveToggle endpoint={`/api/admin/orders/${order.id}`} archived={Boolean(order.archivedAt)} />
                )}
              </div>
            </div>
          </Card>
        ))}
        {!rows.length && <Card className="p-8 text-center text-sm text-stone-500">No orders {current !== 'all' ? `with status "${current}"` : 'yet'}.</Card>}
      </div>

      <Card className="hidden overflow-hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-stone-50 text-stone-500">
              <tr>
                <th className="px-5 py-3 text-left">Order</th>
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-left">Customer</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id} className="border-t border-stone-100 hover:bg-stone-50/40">
                  <td className="px-5 py-3 font-mono text-xs">{order.orderNumber}</td>
                  <td className="px-5 py-3 text-stone-600">{new Date(order.createdAt).toLocaleDateString('en-ZA')}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium">{order.customerName}</p>
                    <p className="text-xs text-stone-500">{order.email}</p>
                  </td>
                  <td className="px-5 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyle(order.status)}`}>{order.status}</span></td>
                  <td className="px-5 py-3 text-right tabular-nums">{rands(order.totalCents)}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/orders/${order.id}`} className="font-medium text-emerald-800 hover:underline">View</Link>
                      {(archived || order.status === 'delivered') && (
                        <ArchiveToggle endpoint={`/api/admin/orders/${order.id}`} archived={Boolean(order.archivedAt)} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6} className="px-5 py-12 text-center text-stone-500">No orders {current !== 'all' ? `with status "${current}"` : 'yet'}.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
