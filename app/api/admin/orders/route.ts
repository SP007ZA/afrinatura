import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { requirePermission } from '@/lib/rbac';
import { isOrderStatus, type OrderStatus } from '@/lib/order-status';

export async function GET(req: NextRequest) {
  const guard = await requirePermission('orders.read');
  if (!guard.ok) return guard.response;

  const requestedStatus = new URL(req.url).searchParams.get('status');
  if (requestedStatus && requestedStatus !== 'all' && !isOrderStatus(requestedStatus)) {
    return NextResponse.json({ error: 'Invalid order status filter' }, { status: 400 });
  }
  const status: OrderStatus | undefined =
    requestedStatus && requestedStatus !== 'all' && isOrderStatus(requestedStatus)
      ? requestedStatus
      : undefined;
  const archived = new URL(req.url).searchParams.get('archived') === 'true';

  const rows = await db.select().from(orders)
    .where(and(
      status ? eq(orders.status, status) : undefined,
      archived ? isNotNull(orders.archivedAt) : isNull(orders.archivedAt),
    ))
    .orderBy(desc(orders.createdAt))
    .limit(200);
  return NextResponse.json({ orders: rows });
}
