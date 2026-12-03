import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders, products } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { DashboardNotifications } from '@/components/admin/dashboard-notifications';
import { getAdminNotifications } from '@/lib/queries/admin-notifications';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  await requirePagePermission('dashboard.read');
  const [[productCount], [revenue], recent, notifications] = await Promise.all([
    db.select({ v: count() }).from(products),
    db.select({ v: sql<number>`coalesce(sum(${orders.totalCents}), 0)` })
      .from(orders).where(and(eq(orders.status, 'paid'), isNull(orders.archivedAt))),
    db.select().from(orders).where(isNull(orders.archivedAt)).orderBy(desc(orders.createdAt)).limit(5),
    getAdminNotifications(),
  ]);

  const stats = [
    { label: 'Products', value: productCount.v },
    { label: 'Orders to review', value: notifications.counts.orders },
    { label: 'Reviews to moderate', value: notifications.counts.reviews },
    { label: 'New enquiries', value: notifications.counts.enquiries },
    { label: 'Revenue (paid)', value: `R${((revenue.v ?? 0) / 100).toLocaleString('en-ZA')}` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <DashboardNotifications initial={notifications} />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-xs uppercase tracking-wide text-stone-500">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200">
          <h2 className="font-semibold">Recent orders</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="text-left px-5 py-2">Order</th>
              <th className="text-left px-5 py-2">Customer</th>
              <th className="text-left px-5 py-2">Status</th>
              <th className="text-right px-5 py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id} className="border-t border-stone-100">
                <td className="px-5 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-5 py-3">{o.customerName}</td>
                <td className="px-5 py-3 capitalize">{o.status}</td>
                <td className="px-5 py-3 text-right">R{(o.totalCents / 100).toFixed(2)}</td>
              </tr>
            ))}
            {!recent.length && <tr><td colSpan={4} className="px-5 py-8 text-center text-stone-500">No orders yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}