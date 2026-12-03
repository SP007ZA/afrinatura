import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { cartItems, carts, productVariants } from '@/lib/db/schema';
import { getCartToken, getOrCreateCart, readCart } from '@/lib/cart';

const addSchema = z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(20) });
const updateSchema = z.object({ itemId: z.string().uuid(), qty: z.number().int().min(0).max(20) });

export async function GET() {
  return NextResponse.json(await readCart(await getCartToken()));
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const token = await getOrCreateCart();
  const [cart] = await db.select().from(carts).where(eq(carts.token, token)).limit(1);
  const [variant] = await db.select().from(productVariants).where(eq(productVariants.id, parsed.data.variantId)).limit(1);
  if (!variant) return NextResponse.json({ error: 'Product option not found' }, { status: 404 });

  const [existing] = await db.select().from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variant.id))).limit(1);
  const nextQty = (existing?.qty ?? 0) + parsed.data.qty;
  if (nextQty > variant.stockQty) {
    return NextResponse.json({ error: `Only ${variant.stockQty} available for this product option` }, { status: 409 });
  }

  if (existing) {
    await db.update(cartItems).set({ qty: nextQty }).where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, variantId: variant.id, qty: parsed.data.qty, unitPriceCents: variant.priceCents });
  }
  return NextResponse.json(await readCart(token));
}

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const token = await getCartToken();
  if (!token) return NextResponse.json({ error: 'No cart' }, { status: 404 });
  const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.token, token)).limit(1);
  if (!cart) return NextResponse.json({ error: 'No cart' }, { status: 404 });
  const [item] = await db.select().from(cartItems)
    .where(and(eq(cartItems.id, parsed.data.itemId), eq(cartItems.cartId, cart.id))).limit(1);
  if (!item) return NextResponse.json({ error: 'Cart item not found' }, { status: 404 });

  if (parsed.data.qty === 0) {
    await db.delete(cartItems).where(and(eq(cartItems.id, item.id), eq(cartItems.cartId, cart.id)));
  } else {
    const [variant] = await db.select().from(productVariants).where(eq(productVariants.id, item.variantId)).limit(1);
    if (!variant || parsed.data.qty > variant.stockQty) {
      return NextResponse.json({ error: `Only ${variant?.stockQty ?? 0} available for this product option` }, { status: 409 });
    }
    await db.update(cartItems).set({ qty: parsed.data.qty })
      .where(and(eq(cartItems.id, item.id), eq(cartItems.cartId, cart.id)));
  }
  return NextResponse.json(await readCart(token));
}