import { NextRequest, NextResponse } from 'next/server';
import { desc, eq, and, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { reviews, products } from '@/lib/db/schema';
import { requirePermission } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  const guard = await requirePermission('reviews.read');
  if (!guard.ok) return guard.response;

  const status = new URL(req.url).searchParams.get('status');
  const archived = new URL(req.url).searchParams.get('archived') === 'true';
  const conds: SQL[] = [];
  if (status && status !== 'all') conds.push(eq(reviews.status, status as any));
  conds.push(archived ? isNotNull(reviews.archivedAt) : isNull(reviews.archivedAt));

  const rows = await db
    .select({
      id: reviews.id, author: reviews.author, rating: reviews.rating,
      title: reviews.title, body: reviews.body, status: reviews.status,
      archivedAt: reviews.archivedAt,
      createdAt: reviews.createdAt, productId: reviews.productId,
      productName: products.name, productSlug: products.slug,
    })
    .from(reviews)
    .leftJoin(products, eq(reviews.productId, products.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(200);

  return NextResponse.json({ reviews: rows });
}