import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

const orderNumberSchema = z.string().regex(/^AFR-[A-F0-9]{12}$/);
const paidStatuses = new Set(['paid', 'processing', 'shipped', 'delivered']);

export async function GET(req: NextRequest) {
  const parsed = orderNumberSchema.safeParse(req.nextUrl.searchParams.get('order'));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid order reference' }, { status: 400 });

  const [order] = await db.select({ status: orders.status })
    .from(orders)
    .where(eq(orders.orderNumber, parsed.data))
    .limit(1);
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  return NextResponse.json(
    { paid: paidStatuses.has(order.status) },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}
