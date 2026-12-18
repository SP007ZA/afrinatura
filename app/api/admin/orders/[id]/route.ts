import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { orders, orderItems } from '@/lib/db/schema';
import { ORDER_STATUSES } from '@/lib/order-status';
import { markOrderPaid } from '@/lib/mark-order-paid';
import { sendOrderStatusUpdate, sendPaymentReceived, sendReviewRequest } from '@/lib/email';
import { publishAdminUpdate, publishOrderUpdate } from '@/lib/admin-realtime';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';

const idSchema = z.string().uuid();
const patchSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  courierTracking: z.string().trim().max(200).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  archived: z.boolean().optional(),
}).strict();

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('orders.read');
  if (!guard.ok) return guard.response;

  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });
  }
  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return NextResponse.json({ order, items });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('orders.update');
  if (!guard.ok) return guard.response;

  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid order update' }, { status: 400 });
  }
  if (!Object.keys(parsed.data).length) {
    return NextResponse.json({ error: 'Provide at least one order field to update' }, { status: 400 });
  }

  const [current] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!current) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const processingPayment = parsed.data.status === 'paid' && !current.paidAt;
  const statusChanged = parsed.data.status !== undefined && parsed.data.status !== current.status;
  const trackingChanged = parsed.data.courierTracking !== undefined
    && parsed.data.courierTracking !== current.courierTracking;
  const resultingStatus = parsed.data.status ?? current.status;
  const deliveringNow = statusChanged && parsed.data.status === 'delivered' && !current.reviewRequestedAt;
  const protectedOrderPermission = parsed.data.status === 'cancelled'
    ? 'orders.cancel'
    : parsed.data.status === 'paid' ? 'orders.approve' : null;
  if (protectedOrderPermission
    && !guard.access.roleKeys.includes('super_admin')
    && !guard.access.permissionKeys.includes(protectedOrderPermission)) {
    return NextResponse.json({ error: 'You do not have permission to approve this order status change' }, { status: 403 });
  }
  if (parsed.data.archived === true && resultingStatus !== 'delivered') {
    return NextResponse.json({ error: 'Only delivered orders can be archived' }, { status: 409 });
  }
  if (processingPayment) {
    if (current.status !== 'pending') {
      return NextResponse.json({ error: 'Only pending orders can be marked paid' }, { status: 409 });
    }
    const processed = await markOrderPaid(current.id);
    if (!processed) return NextResponse.json({ error: 'Order status changed. Refresh and try again.' }, { status: 409 });
    await recordStaffActivity(guard.userId, 'mark_paid', 'order', current.id);
    try {
      await sendPaymentReceived(current.email, current.orderNumber);
    } catch (error) {
      console.error('Unable to send manual payment confirmation email', error);
    }
  }

  const update: {
    status?: typeof ORDER_STATUSES[number];
    courierTracking?: string | null;
    notes?: string | null;
    archivedAt?: Date | null;
    paidAt?: Date;
    shippedAt?: Date;
  } = {};
  if (parsed.data.status && !processingPayment) update.status = parsed.data.status;
  if (parsed.data.archived !== undefined) {
    update.archivedAt = parsed.data.archived ? current.archivedAt ?? new Date() : null;
  } else if (current.archivedAt && resultingStatus !== 'delivered') {
    update.archivedAt = null;
  }
  if (parsed.data.courierTracking !== undefined) update.courierTracking = parsed.data.courierTracking;
  if (parsed.data.notes !== undefined) update.notes = parsed.data.notes;
  if (parsed.data.status === 'shipped' && !current.shippedAt) update.shippedAt = new Date();

  if (Object.keys(update).length) {
    const [updated] = await db.update(orders).set(update)
      .where(eq(orders.id, current.id)).returning({ id: orders.id });
    if (!updated) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    await recordStaffActivity(guard.userId, 'update', 'order', current.id, {
      status: parsed.data.status,
      archived: parsed.data.archived,
      trackingChanged,
    });
    await publishAdminUpdate();
    if ((statusChanged && !processingPayment) || trackingChanged) {
      await publishOrderUpdate(current.id);
    }
if (statusChanged && !processingPayment && parsed.data.status) {
  try {
    await sendOrderStatusUpdate(
      current.email,
      current.orderNumber,
      parsed.data.status,
      parsed.data.courierTracking ?? current.courierTracking,
    );
  } catch (error) {
    console.error('Unable to send order status email', error);
  }
}

    if (deliveringNow) {
  try {
    const items = await db
      .select({ productName: orderItems.productName, variantName: orderItems.variantName })
      .from(orderItems)
      .where(eq(orderItems.orderId, current.id));
    await sendReviewRequest(current.email, {
      name: current.customerName,
      orderNumber: current.orderNumber,
      items,
    }, { delayMinutes: 10 });
    await db.update(orders)
      .set({ reviewRequestedAt: new Date() })
      .where(eq(orders.id, current.id));
  } catch (error) {
    console.error('Unable to schedule review request email', error);
  }
}
  }
  return NextResponse.json({ ok: true });
}