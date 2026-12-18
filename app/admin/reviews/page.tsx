import Link from 'next/link';
import { desc, eq, and, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { Star } from 'lucide-react';
import { db } from '@/lib/db';
import { reviews, products } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { ReviewActions } from '@/components/admin/review-actions';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const FILTERS = ['pending','approved','rejected','all'] as const;

export default async function AdminReviewsPage({ searchParams }: { searchParams: { status?: string; archived?: string } }) {
  await requirePagePermission('reviews.read');
  const current = searchParams.status ?? 'pending';
  const archived = searchParams.archived === 'true';
  const conds: SQL[] = [];
  if (current !== 'all') conds.push(eq(reviews.status, current as any));
  conds.push(archived ? isNotNull(reviews.archivedAt) : isNull(reviews.archivedAt));

    const rows = await db
    .select({
      id: reviews.id, author: reviews.author, rating: reviews.rating,
      title: reviews.title, body: reviews.body, status: reviews.status,
      archivedAt: reviews.archivedAt, createdAt: reviews.createdAt,
      orderId: reviews.orderId,
      productName: products.name, productSlug: products.slug,
    })
    .from(reviews)
    .leftJoin(products, eq(reviews.productId, products.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(200);
  const hrefFor = (status: string, showArchived = archived) => {
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    if (showArchived) params.set('archived', 'true');
    const query = params.toString();
    return query ? `/admin/reviews?${query}` : '/admin/reviews';
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={hrefFor(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium border ${
              current === f ? 'bg-emerald-900 text-white border-emerald-900'
              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}>{f}</Link>
        ))}
      </div>
      <nav aria-label="Review archive" className="flex gap-2">
        {[false, true].map((showArchived) => (
            <Link key={String(showArchived)} href={hrefFor(showArchived && !archived ? 'all' : current, showArchived)}
              aria-current={archived === showArchived ? 'page' : undefined}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                archived === showArchived
                  ? 'border-stone-700 bg-stone-700 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}>
              {showArchived ? 'Archived' : 'Active'}
            </Link>
        ))}
      </nav>

      <div className="space-y-3">
        {rows.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex">
                    {[1,2,3,4,5].map((n) => (
                      <Star key={n} className={`w-4 h-4 ${n <= r.rating ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
                    ))}
                  </div>
                  <span className="font-medium">{r.author}</span>
                  {r.title && <span className="text-stone-500">· {r.title}</span>}
                </div>
                <p className="text-sm text-stone-700">{r.body}</p>
                               <p className="mt-2 text-xs text-stone-500">
                  On <Link href={`/product/${r.productSlug}`} className="text-emerald-800 hover:underline">{r.productName ?? 'deleted product'}</Link>
                  {' · '}{new Date(r.createdAt).toLocaleDateString('en-ZA')}
                  {' · '}<span className="font-medium">{r.status}</span>
                  {r.orderId && (
                    <>
                      {' · '}
                      <Link href={`/admin/orders/${r.orderId}`} className="text-emerald-800 hover:underline">
                        From order
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <ReviewActions reviewId={r.id} status={r.status} archived={Boolean(r.archivedAt)} />
            </div>
          </Card>
        ))}
        {!rows.length && (
          <Card className="p-12 text-center text-stone-500">No {current !== 'all' ? current : ''} reviews.</Card>
        )}
      </div>
    </div>
  );
}