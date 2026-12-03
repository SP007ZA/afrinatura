import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { PaymentConfirmation } from './payment-confirmation';

export default async function SuccessPage({ searchParams }: { searchParams: { order?: string } }) {
  const orderNumber = searchParams.order;
  const [order] = orderNumber
    ? await db.select({ status: orders.status }).from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
    : [];
  const paid = order?.status === 'paid' || order?.status === 'processing' || order?.status === 'shipped' || order?.status === 'delivered';

  return <PaymentConfirmation orderNumber={orderNumber ?? null} initiallyPaid={paid} />;
}
