import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { orders, orderItems } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { OrderStatusForm } from '@/components/admin/order-status-form';
import { ArchiveToggle } from '@/components/admin/archive-toggle';
import { getProductImageSrc } from '@/lib/product-image';
import { rands } from '@/lib/utils';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

function addressString(address: Record<string, unknown>, key: string) {
  const value = address[key];
  return typeof value === 'string' ? value : '';
}

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  await requirePagePermission('orders.read');
  if (!z.string().uuid().safeParse(params.id).success) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));

  const rawAddress = order.shippingAddress;
  const address = typeof rawAddress === 'object' && rawAddress !== null && !Array.isArray(rawAddress)
    ? rawAddress as Record<string, unknown>
    : {};

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-stone-600 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-all font-mono text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-stone-500">Placed {new Date(order.createdAt).toLocaleString('en-ZA')}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-fit rounded-full bg-stone-100 px-3 py-1 text-sm font-medium capitalize text-stone-700">
            {order.status}{order.archivedAt ? ' · archived' : ''}
          </span>
          {(order.status === 'delivered' || order.archivedAt) && (
            <ArchiveToggle endpoint={`/api/admin/orders/${order.id}`} archived={Boolean(order.archivedAt)} />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="p-4 sm:p-5">
            <h2 className="mb-4 font-semibold">Items</h2>
            <div className="divide-y divide-stone-100">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100 sm:h-16 sm:w-16">
                    {item.imageUrl && <Image unoptimized src={getProductImageSrc(item.imageUrl)!} alt={item.productName} fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-stone-900">{item.productName}</p>
                    {item.variantName && <p className="text-xs text-stone-500">{item.variantName}</p>}
                    <p className="mt-1 text-xs text-stone-500">Qty {item.qty} · {rands(item.unitPriceCents)} each</p>
                  </div>
                  <strong className="shrink-0 text-sm tabular-nums">{rands(item.lineTotalCents)}</strong>
                </div>
              ))}
              {!items.length && <p className="py-4 text-sm text-stone-500">No item details were saved for this order.</p>}
            </div>
            <dl className="mt-5 space-y-2 border-t border-stone-200 pt-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-stone-600">Subtotal</dt><dd className="tabular-nums">{rands(order.subtotalCents)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-stone-600">Shipping</dt><dd className="tabular-nums">{rands(order.shippingCents)}</dd></div>
              <div className="flex justify-between gap-4 border-t border-stone-200 pt-3 font-semibold"><dt>Total</dt><dd className="tabular-nums">{rands(order.totalCents)}</dd></div>
            </dl>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-semibold">Shipping address</h2>
            <p className="font-medium">{order.customerName}</p>
            <p className="text-sm text-stone-600">{addressString(address, 'line1')}</p>
            {addressString(address, 'line2') && <p className="text-sm text-stone-600">{addressString(address, 'line2')}</p>}
            <p className="text-sm text-stone-600">{[addressString(address, 'suburb'), addressString(address, 'city')].filter(Boolean).join(', ')}</p>
            <p className="text-sm text-stone-600">{[addressString(address, 'province'), addressString(address, 'postalCode')].filter(Boolean).join(' ')}</p>
            <div className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
              <p><span className="text-stone-500">Shipping vendor:</span> {addressString(address, 'shippingVendorName') || 'Not recorded'}</p>
              <p><span className="text-stone-500">Email:</span> {order.email}</p>
              {order.phone && <p><span className="text-stone-500">Phone:</span> {order.phone}</p>}
            </div>
            {order.notes && <div className="mt-3 border-t border-stone-100 pt-3"><p className="text-xs font-medium text-stone-500">Customer notes</p><p className="mt-1 whitespace-pre-line text-sm text-stone-700">{order.notes}</p></div>}
          </Card>
        </div>

        <Card className="h-fit p-4 sm:p-5">
          <h2 className="mb-3 font-semibold">Manage order</h2>
          <OrderStatusForm
            orderId={order.id}
            currentStatus={order.status}
            currentTracking={order.courierTracking}
            currentNotes={order.notes}
          />
        </Card>
      </div>
    </div>
  );
}
