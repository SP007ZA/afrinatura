import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { cartItems, orderItems, orders, users } from '@/lib/db/schema';
import { getCartToken, readCart } from '@/lib/cart';
import { shippingFor } from '@/lib/shipping';
import { customerAddressSchema } from '@/lib/customer-profile';
import { getShippingSettings } from '@/lib/queries/shipping';
import { buildPayfastForm } from '@/lib/payfast';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { publishAdminUpdate } from '@/lib/admin-realtime';
import { sendOrderConfirmation, sendOrderAdminNew } from '@/lib/email';

const schema = z.object({
  customerName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  shippingVendorId: z.string().uuid('Select a shipping vendor'),
  address: customerAddressSchema,
  notes: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid checkout request' }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check your delivery details' }, { status: 400 });
  }

  const session = await auth();
  const accountEmail = session?.user?.email?.trim().toLowerCase();
  let accountUser: typeof users.$inferSelect | undefined;
  if (accountEmail) {
    [accountUser] = await db.select().from(users).where(eq(users.email, accountEmail)).limit(1);
    if (!accountUser) {
      return NextResponse.json({ error: 'Your account could not be loaded. Sign in again or continue as a guest.' }, { status: 401 });
    }
  }
  const customerEmail = accountUser?.email ?? parsed.data.email.trim().toLowerCase();

  const token = await getCartToken();
  const cart = await readCart(token);
  if (!cart.cartId || !cart.items.length) return NextResponse.json({ error: 'Your cart is empty' }, { status: 400 });

  const unavailable = cart.items.find((item) => item.productStatus !== 'live' || item.stockQty < item.qty);
  if (unavailable) {
    return NextResponse.json({
      error: `${unavailable.productName} (${unavailable.variantName}) is no longer available in the requested quantity. Update your cart and try again.`,
    }, { status: 409 });
  }

  const priceChanges = cart.items.filter((item) => item.unitPriceCents !== item.currentPriceCents);
  if (priceChanges.length) {
    for (const item of priceChanges) {
      await db.update(cartItems).set({ unitPriceCents: item.currentPriceCents }).where(eq(cartItems.id, item.id));
    }
    return NextResponse.json({ error: 'Some prices changed. Review your updated cart before continuing.' }, { status: 409 });
  }

  const subtotal = cart.items.reduce((sum, item) => sum + item.discountedUnitPriceCents * item.qty, 0);
  const shippingSettings = await getShippingSettings();
  const shippingVendor = shippingSettings.shippingVendors.find((vendor) => vendor.id === parsed.data.shippingVendorId);
  if (!shippingVendor) {
    return NextResponse.json({ error: 'The selected shipping vendor is no longer available. Refresh checkout and choose another.' }, { status: 400 });
  }
  const shipping = shippingFor(
    parsed.data.address.province,
    subtotal,
    shippingVendor,
    shippingSettings.freeShippingThresholdCents,
  );
  const total = subtotal + shipping;
  const orderNumber = `AFR-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  const [first, ...rest] = parsed.data.customerName.split(/\s+/);
  let payfast: ReturnType<typeof buildPayfastForm>;
  try {
    payfast = buildPayfastForm({
      orderNumber, amountCents: total, itemName: `Afrinatura order ${orderNumber}`,
      nameFirst: first, nameLast: rest.join(' ') || '-', email: customerEmail,
    });
  } catch (error) {
    console.error('Unable to prepare PayFast checkout', error);
    return NextResponse.json({ error: 'Online payment is temporarily unavailable. Please try again later.' }, { status: 503 });
  }

  if (accountUser) {
    await db.update(users).set({
      name: parsed.data.customerName,
      phone: parsed.data.phone,
      defaultShippingAddress: parsed.data.address,
    }).where(eq(users.id, accountUser.id));
  }

  const [order] = await db.insert(orders).values({
    orderNumber, userId: accountUser?.id ?? null, email: customerEmail, phone: parsed.data.phone,
    customerName: parsed.data.customerName,
    shippingAddress: {
      ...parsed.data.address,
      shippingVendorId: shippingVendor.id,
      shippingVendorName: shippingVendor.name,
    },
    subtotalCents: subtotal, shippingCents: shipping, totalCents: total,
    status: 'pending', notes: parsed.data.notes,
  }).returning();
  if (!order) return NextResponse.json({ error: 'Unable to create your order. Please try again.' }, { status: 500 });

  try {
    await db.insert(orderItems).values(
      cart.items.map((it) => ({
      orderId: order.id, variantId: it.variantId,
      cartItemId: it.id, imageUrl: it.image,
      productName: it.productName, variantName: it.variantName,
      qty: it.qty, unitPriceCents: it.discountedUnitPriceCents,
      lineTotalCents: it.discountedUnitPriceCents * it.qty,
      }))
    );
  } catch (error) {
    await db.delete(orders).where(eq(orders.id, order.id));
    throw error;
  }

  await publishAdminUpdate();

  try {
   
   const placedAt = new Date().toLocaleString('en-ZA', {
    timeZone: 'Africa/Johannesburg',
  });
  const orderItemsForEmail = cart.items.map((it) => ({
    productName: it.productName,
    variantName: it.variantName,
    imageUrl: it.image,
    qty: it.qty,
    unitPriceCents: it.discountedUnitPriceCents,
    lineTotalCents: it.discountedUnitPriceCents * it.qty,
  }));
  const shippingAddressForEmail = {
    ...parsed.data.address,
    shippingVendorName: shippingVendor.name,
  };

  const emailResults = await Promise.allSettled([
    sendOrderConfirmation(customerEmail, {
      orderNumber,
      customerName: parsed.data.customerName,
      items: orderItemsForEmail,
      subtotalCents: subtotal,
      shippingCents: shipping,
      totalCents: total,
      shippingAddress: shippingAddressForEmail,
      placedAt,
    }),
    sendOrderAdminNew({
      orderNumber,
      customerName: parsed.data.customerName,
      email: customerEmail,
      phone: parsed.data.phone,
      items: orderItemsForEmail,
      subtotalCents: subtotal,
      shippingCents: shipping,
      totalCents: total,
      shippingAddress: shippingAddressForEmail,
      notes: parsed.data.notes ?? null,
      placedAt,
    }),
  ]);
  for (const result of emailResults) {
    if (result.status === 'rejected') {
      console.error('Unable to send order email', result.reason);
    }
  }
  } catch (error) {
    console.error('Unable to send pending order email', error);
  }

  revalidatePath('/cart');
  return NextResponse.json({ orderNumber, payfast });
}