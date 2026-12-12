'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export function PaymentConfirmation({ orderNumber, initiallyPaid }: {
  orderNumber: string | null;
  initiallyPaid: boolean;
}) {
  const [paid, setPaid] = useState(initiallyPaid);

  useEffect(() => {
    if (!orderNumber || initiallyPaid) return;
    const orderRef = orderNumber;

    let active = true;
    let checks = 0;
    let timer: ReturnType<typeof setTimeout>;

    async function refreshStatus() {
      try {
        const response = await fetch(`/api/payfast/status?order=${encodeURIComponent(orderRef)}`, {
          cache: 'no-store',
        });
        if (!response.ok) throw new Error('Unable to check payment status.');
        const result: unknown = await response.json();
        if (!result || typeof result !== 'object' || !('paid' in result) || typeof result.paid !== 'boolean') {
          throw new Error('Invalid payment status response.');
        }
        if (!active) return;
        if (result.paid) {
          setPaid(true);
          return;
        }
      } catch (error) {
        console.error('Unable to refresh PayFast payment status', error);
      }

      checks += 1;
      if (active && checks < 24) timer = setTimeout(() => { void refreshStatus(); }, 5_000);
    }

    void refreshStatus();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [initiallyPaid, orderNumber]);

  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-3xl text-brand">{paid ? '✓' : '…'}</div>
      <h1 className="mt-6 font-serif text-4xl text-brand">{paid ? 'Payment confirmed' : 'Payment is being confirmed'}</h1>
      <p className="mt-3 text-stone-600">
        {paid
          ? 'Thank you. Your order is confirmed.'
          : 'We are waiting for PayFast’s verified payment notification. This page will check for an update for up to two minutes.'}
        {orderNumber && <> Order reference: <strong>{orderNumber}</strong>.</>}
      </p>
      <Link href="/#shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
    </div>
  );
}
