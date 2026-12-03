import { Resend } from 'resend';
import type { OrderStatus } from '@/lib/order-status';
const FROM = process.env.EMAIL_FROM ?? 'Afrinatura <info@afrinatura.co.za>';

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is required to send email');
  }
  return new Resend(process.env.RESEND_API_KEY);
}

async function sendEmail(email: string, subject: string, html: string) {
  const { error } = await getResend().emails.send({
    from: FROM,
    to: email,
    subject,
    html,
  });
  if (error) throw new Error(`Unable to send email: ${error.message}`);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!);
}

export async function sendOrderConfirmation(email: string, orderNumber: string, totalCents: number) {
  await sendEmail(
    email,
    `Order ${orderNumber} received — Afrinatura`,
    `<h2>Thank you for your order</h2><p>Your order <b>${orderNumber}</b> is awaiting payment confirmation.</p><p>Total: <b>R${(totalCents / 100).toFixed(2)}</b></p>`,
  );
}

export async function sendPaymentReceived(email: string, orderNumber: string) {
  await sendEmail(
    email,
    `Payment received — ${orderNumber}`,
    `<h2>Payment confirmed</h2><p>We're packing order <b>${orderNumber}</b> now and will send your shipping tracking details shortly.</p>`,
  );
}

export async function sendOrderStatusUpdate(
  email: string,
  orderNumber: string,
  status: OrderStatus,
  courierTracking: string | null,
) {
  const tracking = courierTracking
    ? `<p>Courier tracking number: <b>${escapeHtml(courierTracking)}</b></p>`
    : '';
  await sendEmail(
    email,
    `Order ${orderNumber} status: ${status} — Afrinatura`,
    `<h2>Your order status has changed</h2><p>Order <b>${orderNumber}</b> is now <b>${status}</b>.</p>${tracking}`,
  );
}