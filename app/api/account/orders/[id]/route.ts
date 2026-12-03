import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';

const idSchema = z.string().uuid();

async function getOwnedOrder(id: string) {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!idSchema.safeParse(id).success) {
    return { response: NextResponse.json({ error: 'Invalid order ID' }, { status: 400 }) };
  }

  const [order] = await db.select({
    id: orders.id,
    email: orders.email,
    status: orders.status,
    courierTracking: orders.courierTracking,
    createdAt: orders.createdAt,
    paidAt: orders.paidAt,
    shippedAt: orders.shippedAt,
  }).from(orders).where(eq(orders.id, id)).limit(1);

  if (!order || order.email.trim().toLowerCase() !== email) {
    return { response: NextResponse.json({ error: 'Order not found' }, { status: 404 }) };
  }
  return { order };
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const result = await getOwnedOrder(params.id);
  if (!result.order) return result.response;

  return NextResponse.json({
    order: {
      status: result.order.status,
      courierTracking: result.order.courierTracking,
      createdAt: result.order.createdAt.toISOString(),
      paidAt: result.order.paidAt?.toISOString() ?? null,
      shippedAt: result.order.shippedAt?.toISOString() ?? null,
    },
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}
