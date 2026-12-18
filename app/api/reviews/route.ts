import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orderItems, orders, productVariants, reviews } from '@/lib/db/schema';
import { publishAdminUpdate } from '@/lib/admin-realtime';

const schema = z.object({
  productId: z.string().uuid(),
  orderNumber: z.string().regex(/^AFR-[A-F0-9]{12}$/).optional(),
  author: z.string().min(2).optional(),
  email: z.string().email().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  body: z.string().min(10),
}).superRefine((value, ctx) => {
  if (!value.orderNumber && !value.author) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['author'],
      message: 'Name is required when submitting without an order.',
    });
  }
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please complete the review correctly.' }, { status: 400 });
  }
  const d = parsed.data;

  if (d.orderNumber) {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, d.orderNumber))
      .limit(1);
    if (!order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const items = await db
      .select({ variantId: orderItems.variantId })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    const variantIds = items
      .map((it) => it.variantId)
      .filter((v): v is string => Boolean(v));

    const variants = variantIds.length
      ? await db
          .select({ productId: productVariants.productId })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
      : [];
    const productIdsInOrder = new Set(variants.map((v) => v.productId));
    if (!productIdsInOrder.has(d.productId)) {
      return NextResponse.json({ error: 'This product is not part of that order.' }, { status: 400 });
    }

    const [existing] = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(and(eq(reviews.orderId, order.id), eq(reviews.productId, d.productId)))
      .limit(1);
    if (existing) {
      return NextResponse.json({ error: 'You already reviewed this product from this order.' }, { status: 409 });
    }

    await db.insert(reviews).values({
      productId: d.productId,
      orderId: order.id,
      author: order.customerName,
      email: order.email,
      rating: d.rating,
      title: d.title ?? null,
      body: d.body,
      status: 'pending',
    });
  } else {
    await db.insert(reviews).values({
      productId: d.productId,
      author: d.author!,
      email: d.email,
      rating: d.rating,
      title: d.title,
      body: d.body,
      status: 'pending',
    });
  }

  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}