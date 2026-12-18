import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { verifyPayfastITN } from '@/lib/payfast';
import { sendPaymentReceived, sendOrderAdminPaid } from '@/lib/email';
import { markOrderPaid } from '@/lib/mark-order-paid';

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const data: Record<string, string> = {};
  form.forEach((v, k) => { data[k] = String(v); });

  if (!process.env.PAYFAST_MERCHANT_ID || data.merchant_id !== process.env.PAYFAST_MERCHANT_ID.trim()) {
    return new NextResponse('Invalid merchant', { status: 400 });
  }
  if (!await verifyPayfastITN(data)) return new NextResponse('Invalid PayFast notification', { status: 400 });

  const orderNumber = data.m_payment_id;
  const status = data.payment_status;
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  if (!order) return new NextResponse('Order not found', { status: 404 });

  if (status === 'COMPLETE') {
    const grossAmount = Number(data.amount_gross);
    if (!Number.isFinite(grossAmount) || Math.round(grossAmount * 100) !== order.totalCents) {
      return new NextResponse('Payment amount does not match order', { status: 400 });
    }

    const processed = await markOrderPaid(order.id, data.pf_payment_id ?? null);
    if (!processed) return new NextResponse('OK');
    try {
          const paidAt = new Date().toLocaleString('en-ZA', {
      timeZone: 'Africa/Johannesburg',
    });
    const emailResults = await Promise.allSettled([
      sendPaymentReceived(order.email, orderNumber, order.customerName),
      sendOrderAdminPaid({
        orderNumber,
        customerName: order.customerName,
        email: order.email,
        totalCents: order.totalCents,
        paidAt,
        payfastRef: data.pf_payment_id ?? null,
      }),
    ]);
    for (const result of emailResults) {
      if (result.status === 'rejected') {
        console.error('Unable to send payment email', result.reason);
      }
    }
    } catch (error) {
      console.error('Unable to send payment confirmation email', error);
    }
  }
  return new NextResponse('OK');
}