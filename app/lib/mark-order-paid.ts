import { and, eq, exists, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { cartItems, orderItems, orders, productVariants } from '@/lib/db/schema';
import { publishAdminUpdate, publishOrderUpdate } from '@/lib/admin-realtime';

export async function markOrderPaid(orderId: string, payfastRef: string | null = null) {
  const items = await db.select({
    cartItemId: orderItems.cartItemId,
    variantId: orderItems.variantId,
    qty: orderItems.qty,
  }).from(orderItems).where(eq(orderItems.orderId, orderId));

  const quantitiesByVariant = new Map<string, number>();
  for (const item of items) {
    if (item.variantId) {
      quantitiesByVariant.set(item.variantId, (quantitiesByVariant.get(item.variantId) ?? 0) + item.qty);
    }
  }

  const paidAt = new Date();
  const isThisPayment = exists(
    db.select({ id: orders.id }).from(orders).where(and(
      eq(orders.id, orderId),
      eq(orders.status, 'paid'),
      eq(orders.paidAt, paidAt),
    )),
  );
  const stockUpdates = [...quantitiesByVariant].map(([variantId, qty]) =>
    db.update(productVariants)
      .set({ stockQty: sql`greatest(0, ${productVariants.stockQty} - ${qty})` })
      .where(and(eq(productVariants.id, variantId), isThisPayment)),
  );
  const cartItemIds = items.flatMap((item) => item.cartItemId ? [item.cartItemId] : []);
  const cartCleanup = cartItemIds.length
    ? [db.delete(cartItems).where(and(inArray(cartItems.id, cartItemIds), isThisPayment))]
    : [];

  const [paidOrders] = await db.batch([
    db.update(orders)
      .set({ status: 'paid', paidAt, payfastRef })
      .where(and(eq(orders.id, orderId), eq(orders.status, 'pending')))
      .returning({ id: orders.id }),
    ...stockUpdates,
    ...cartCleanup,
  ]);
  const processed = paidOrders.length > 0;
  if (processed) {
    await Promise.all([publishAdminUpdate(), publishOrderUpdate(orderId)]);
  }
  return processed;
}
