import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { products, reviews } from '@/lib/db/schema';

export type CarouselReview = {
  id: string;
  author: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: string;
  verifiedPurchase: boolean;
  product: { slug: string; name: string };
};

export async function listApprovedReviews(limit = 12): Promise<CarouselReview[]> {
  const rows = await db
    .select({
      id: reviews.id,
      author: reviews.author,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      createdAt: reviews.createdAt,
      orderId: reviews.orderId,
      productSlug: products.slug,
      productName: products.name,
    })
    .from(reviews)
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(and(eq(reviews.status, 'approved'), isNull(reviews.archivedAt)))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    author: r.author,
    rating: r.rating,
    title: r.title,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    verifiedPurchase: r.orderId !== null,
    product: { slug: r.productSlug, name: r.productName },
  }));
}