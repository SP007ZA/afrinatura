import { notFound } from 'next/navigation';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orderItems, orders, productVariants, reviews } from '@/lib/db/schema';
import { getProductImageSrc } from '@/lib/product-image';
import { ReviewOrderForm } from '@/components/review-order-form';


export const dynamic = 'force-dynamic';

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: { orderNumber: string };
  searchParams: { rating?: string };
}) {
  const initialRating = (() => {
    const n = Number(searchParams.rating);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
  })();

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, params.orderNumber))
    .limit(1);
  if (!order) notFound();

  const items = await db
    .select({
      productName: orderItems.productName,
      variantName: orderItems.variantName,
      imageUrl: orderItems.imageUrl,
      productId: productVariants.productId,
    })
    .from(orderItems)
    .leftJoin(productVariants, eq(productVariants.id, orderItems.variantId))
    .where(eq(orderItems.orderId, order.id));

  const reviewed = await db
    .select({ productId: reviews.productId })
    .from(reviews)
    .where(eq(reviews.orderId, order.id));
  const reviewedIds = new Set(reviewed.map((r) => r.productId));

  const seen = new Set<string>();
  const formItems = items
    .filter((it): it is typeof it & { productId: string } => it.productId !== null)
    .filter((it) => {
      if (seen.has(it.productId)) return false;
      seen.add(it.productId);
      return true;
    })
    .map((it) => ({
      productId: it.productId,
      productName: it.productName,
      variantName: it.variantName,
      imageSrc: it.imageUrl ? getProductImageSrc(it.imageUrl) : null,
      alreadyReviewed: reviewedIds.has(it.productId),
    }));

  const firstName = order.customerName.split(' ')[0];

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">
        Review your order
      </p>
      <h1 className="mt-2 font-serif text-4xl text-brand">Order {order.orderNumber}</h1>
      <p className="mt-3 text-stone-600">
        Hi {firstName}, thanks for your purchase. Tell us what you thought of each
        product — your review helps other customers.
      </p>

      <div className="mt-8">
        {formItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand/20 p-8 text-center text-stone-500">
            We couldn&apos;t find any products in this order to review.{' '}
            <Link href="/" className="text-brand underline">Return to the shop</Link>.
          </div>
        ) : (
          <ReviewOrderForm
            orderNumber={order.orderNumber}
            items={formItems}
            initialRating={initialRating}
          />
        )}
      </div>
    </div>
  );
}