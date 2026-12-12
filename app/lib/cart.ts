import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { cartItems, carts, productImages, products, productVariants } from '@/lib/db/schema';
import { getDiscountedUnitPriceCents, getVolumeDiscountPercent } from '@/lib/volume-discounts';
import { getVolumeDiscountSettings } from '@/lib/queries/volume-discounts';

const COOKIE = 'afrinatura_cart';
const COOKIE_OPTS = {
  httpOnly: true, sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/', maxAge: 60 * 60 * 24 * 30,
};

export async function getCartToken(): Promise<string | null> {
  return cookies().get(COOKIE)?.value ?? null;
}

export async function getOrCreateCart(): Promise<string> {
  const store = cookies();
  const existing = store.get(COOKIE)?.value;
  if (existing) {
    const [c] = await db.select().from(carts).where(eq(carts.token, existing)).limit(1);
    if (c) return c.token;
  }
  const token = randomBytes(24).toString('hex');
  await db.insert(carts).values({ token });
  store.set(COOKIE, token, COOKIE_OPTS);
  return token;
}

export async function readCart(token: string | null) {
  if (!token) return { token: null, items: [], subtotalCents: 0, savingsCents: 0 };
  const [cart] = await db.select().from(carts).where(eq(carts.token, token)).limit(1);
  if (!cart) return { token: null, items: [], subtotalCents: 0, savingsCents: 0 };

  const rows = await db
    .select({
      id: cartItems.id,
      variantId: cartItems.variantId,
      qty: cartItems.qty,
      unitPriceCents: cartItems.unitPriceCents,
      variantName: productVariants.name,
      stockQty: productVariants.stockQty,
      currentPriceCents: productVariants.priceCents,
      compareAtCents: productVariants.compareAtCents,
      productId: products.id,
      productSlug: products.slug,
      productName: products.name,
      productStatus: products.status,
      image: productImages.url,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.sortOrder, 0)))
    .where(eq(cartItems.cartId, cart.id));

  const discounts = await getVolumeDiscountSettings();
  const items = rows.map((row) => {
    const discountPercent = getVolumeDiscountPercent(row.qty, discounts);
    const discountedUnitPriceCents = getDiscountedUnitPriceCents(row.unitPriceCents, row.qty, discounts);
    return {
      ...row,
      discountPercent,
      discountedUnitPriceCents,
      discountCents: (row.unitPriceCents - discountedUnitPriceCents) * row.qty,
    };
  });
  const subtotalCents = items.reduce((sum, item) => sum + item.discountedUnitPriceCents * item.qty, 0);
  const savingsCents = items.reduce((sum, item) => sum + item.discountCents, 0);
  return { token, cartId: cart.id, items, subtotalCents, savingsCents };
}