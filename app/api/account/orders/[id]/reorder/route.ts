import { NextRequest, NextResponse } from 'next/server';
import { eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { cartItems, carts, orderItems, orders, productVariants, products } from '@/lib/db/schema';
import { getOrCreateCart } from '@/lib/cart';
import { auth } from '@/lib/auth';

const idSchema = z.string().uuid();

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Sign in to reorder' }, { status: 401 });
  }

  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order || order.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));

  const variantIds = [
    ...new Set(items.map((it) => it.variantId).filter((v): v is string => Boolean(v))),
  ];
  const variants = variantIds.length
    ? await db.select().from(productVariants).where(inArray(productVariants.id, variantIds))
    : [];
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const productIds = [...new Set(variants.map((v) => v.productId))];
  const productRows = productIds.length
    ? await db
        .select({ id: products.id, status: products.status })
        .from(products)
        .where(inArray(products.id, productIds))
    : [];
  const productStatusById = new Map(productRows.map((p) => [p.id, p.status]));

  const token = await getOrCreateCart();
  const [cart] = await db.select().from(carts).where(eq(carts.token, token)).limit(1);
  if (!cart) {
    return NextResponse.json(
      { error: 'Unable to open your cart. Please try again.' },
      { status: 500 },
    );
  }

  const existingRows = await db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
  const existingByVariant = new Map(existingRows.map((ci) => [ci.variantId, ci]));

  let addedLines = 0;
  const skipped: { name: string; reason: string }[] = [];

  for (const item of items) {
    const label = item.variantName
      ? `${item.productName} (${item.variantName})`
      : item.productName;

    const variant = item.variantId ? variantMap.get(item.variantId) : undefined;
    if (!variant) {
      skipped.push({ name: label, reason: 'No longer available' });
      continue;
    }

    if (productStatusById.get(variant.productId) !== 'live') {
      skipped.push({ name: label, reason: 'No longer available' });
      continue;
    }

    if (variant.stockQty < 1) {
      skipped.push({ name: label, reason: 'Out of stock' });
      continue;
    }

    const existing = existingByVariant.get(variant.id);
    const currentQty = existing?.qty ?? 0;
    const desiredQty = currentQty + item.qty;
    const cappedQty = Math.min(desiredQty, variant.stockQty);
    const addQty = cappedQty - currentQty;

    if (addQty <= 0) {
      skipped.push({ name: label, reason: 'Already at max available in your cart' });
      continue;
    }

    if (existing) {
      await db.update(cartItems).set({ qty: cappedQty }).where(eq(cartItems.id, existing.id));
    } else {
      await db.insert(cartItems).values({
        cartId: cart.id,
        variantId: variant.id,
        qty: addQty,
        unitPriceCents: variant.priceCents,
      });
    }

    addedLines += 1;
    if (addQty < item.qty) {
      skipped.push({ name: label, reason: `Only ${addQty} of ${item.qty} available — added ${addQty}` });
    }
  }

  return NextResponse.json({ added: addedLines, skipped });
}