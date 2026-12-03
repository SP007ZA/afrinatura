import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { getAblyServer, getOrderRealtimeChannel } from '@/lib/admin-realtime';

const idSchema = z.string().uuid();

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });
  }

  const [order] = await db.select({
    id: orders.id,
    email: orders.email,
  }).from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order || order.email.trim().toLowerCase() !== email) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  try {
    const channel = getOrderRealtimeChannel(order.id);
    const tokenRequest = await getAblyServer().auth.createTokenRequest({
      capability: { [channel]: ['subscribe'] },
      clientId: email,
      ttl: 30 * 60 * 1000,
    });
    return NextResponse.json(tokenRequest, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Unable to create customer order realtime token', error);
    return NextResponse.json({ error: 'Realtime service is unavailable' }, { status: 503 });
  }
}
