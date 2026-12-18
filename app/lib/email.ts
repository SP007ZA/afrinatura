import { Resend } from 'resend';
import type { ReactElement } from 'react';
import type { OrderStatus } from '@/lib/order-status';
import EmailVerify, { type EmailVerifyProps } from '@/emails/email-verify';
import PaymentReceived from '@/emails/payment-received';
import OrderStatusUpdate from '@/emails/order-status-update';
import OrderAdminNew, { type OrderAdminNewProps } from '@/emails/order-admin-new';
import OrderAdminPaid, { type OrderAdminPaidProps } from '@/emails/order-admin-paid';
import EnquiryNotification, {
  type EnquiryNotificationProps,
} from '@/emails/enquiry-notification';
import ReviewRequest, { type ReviewRequestProps } from '@/emails/review-request';

import EnquiryAutoReply, {
  type EnquiryAutoReplyProps,
} from '@/emails/enquiry-auto-reply';
import OrderConfirmation, { type OrderConfirmationProps } from '@/emails/order-confirmation';
const FROM = process.env.EMAIL_FROM ?? 'Afrinatura <info@afrinatura.co.za>';
export const ENQUIRY_TO = process.env.ENQUIRY_TO_EMAIL ?? 'info@afrinatura.co.za';
export const ORDERS_TO = process.env.ORDERS_TO_EMAIL ?? 'orders@afrinatura.co.za';

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is required to send email');
  }
  return new Resend(process.env.RESEND_API_KEY);
}

type SendOptions = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  from?: string;
  replyTo?: string;
  scheduledAt?: Date | string;
};

async function sendEmail({ from, to, replyTo, subject, react, scheduledAt }: SendOptions) {
  const scheduledAtIso = scheduledAt instanceof Date ? scheduledAt.toISOString() : scheduledAt;


  const { error } = await getResend().emails.send({
    from: from ?? FROM,
    to,
    replyTo,
    subject,
    react,
    ...(scheduledAtIso ? { scheduledAt: scheduledAtIso } : {}),
  });
  if (error) throw new Error(`Unable to send email: ${error.message}`);
}

export async function sendOrderConfirmation(
  email: string,
  input: OrderConfirmationProps,
) {
  await sendEmail({
    to: email,
    subject: `Order ${input.orderNumber} received — Afrinatura`,
    react: OrderConfirmation(input),
  });
}

export async function sendPaymentReceived(
  email: string,
  orderNumber: string,
  customerName?: string,
) {
  await sendEmail({
    to: email,
    subject: `Payment received — ${orderNumber}`,
    react: PaymentReceived({ orderNumber, customerName }),
  });
}

export async function sendOrderStatusUpdate(
  email: string,
  orderNumber: string,
  status: OrderStatus,
  courierTracking: string | null,
  customerName?: string,
) {
  await sendEmail({
    to: email,
    subject: `Order ${orderNumber} status: ${status} — Afrinatura`,
    react: OrderStatusUpdate({ orderNumber, status, courierTracking, customerName }),
  });
}

export async function sendEnquiryNotification(input: EnquiryNotificationProps) {
  await sendEmail({
    to: ENQUIRY_TO,
    replyTo: input.email,
    subject: `New enquiry${input.subject ? `: ${input.subject}` : ''}`,
    react: EnquiryNotification(input),
  });
}

export async function sendEnquiryAutoReply(
  to: string,
  input: EnquiryAutoReplyProps,
) {
  await sendEmail({
    to,
    subject: 'Thanks for contacting Afrinatura',
    react: EnquiryAutoReply(input),
  });
}

export async function sendOrderAdminNew(input: OrderAdminNewProps) {
  await sendEmail({
    to: ORDERS_TO,
    replyTo: input.email,
    subject: `New order ${input.orderNumber} — awaiting payment`,
    react: OrderAdminNew(input),
  });
}

export async function sendOrderAdminPaid(input: OrderAdminPaidProps) {
  await sendEmail({
    to: ORDERS_TO,
    replyTo: input.email,
    subject: `Payment received — ${input.orderNumber}`,
    react: OrderAdminPaid(input),
  });
}

export async function sendEmailVerification(to: string, input: EmailVerifyProps) {
  await sendEmail({
    to,
    subject: 'Confirm your email address — Afrinatura',
    react: EmailVerify(input),
  });
}

export async function sendReviewRequest(
  to: string,
  input: { name: string; orderNumber: string; items: ReviewRequestProps['items'] },
  opts: { delayMinutes?: number } = {},
) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '');
  if (!site) throw new Error('NEXT_PUBLIC_SITE_URL is required to send review requests');
  const reviewUrl = `${site}/review/${encodeURIComponent(input.orderNumber)}`;
  const scheduledAt = opts.delayMinutes && opts.delayMinutes > 0
    ? new Date(Date.now() + opts.delayMinutes * 60_000)
    : undefined;
  await sendEmail({
    to,
    subject: `How was your order ${input.orderNumber}?`,
    react: ReviewRequest({
      name: input.name,
      orderNumber: input.orderNumber,
      reviewUrl,
      items: input.items,
    }),
    scheduledAt,
  });
}