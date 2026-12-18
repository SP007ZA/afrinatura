import { redirect, notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { orderItems, orders } from '@/lib/db/schema';
import Image from 'next/image';
import { getProductImageSrc } from '@/lib/product-image';
import { rands } from '@/lib/utils';
import { OrderStatusTracker } from '@/components/account/order-status-tracker';
import { ReorderButton } from '@/components/account/reorder-button';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) redirect('/login');
  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order || order.email !== session.user.email) notFound();

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
      <h1 className="font-serif text-4xl text-brand">{order.orderNumber}</h1>
      <OrderStatusTracker
        orderId={order.id}
        initialOrder={{
          status: order.status,
          courierTracking: order.courierTracking,
          createdAt: order.createdAt.toISOString(),
          paidAt: order.paidAt?.toISOString() ?? null,
          shippedAt: order.shippedAt?.toISOString() ?? null,
        }}
      />
      <div className="mt-6 divide-y rounded-2xl border border-brand/10 bg-white">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 p-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
              {item.imageUrl && (
                <Image
                  unoptimized
                  src={getProductImageSrc(item.imageUrl)!}
                  alt={item.productName}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              )}
            </div>
            <span className="min-w-0 flex-1">
              {item.productName}
              <span className="block text-sm text-stone-500">
                {item.variantName} × {item.qty}
              </span>
            </span>
            <strong className="shrink-0">{rands(item.lineTotalCents)}</strong>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <ReorderButton orderId={order.id} />
      </div>
    </div>
  );
}