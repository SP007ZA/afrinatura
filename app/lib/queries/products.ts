import { and, asc, desc, eq, ilike, inArray, isNull, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories, productImages, productVariants, products, reviews } from '@/lib/db/schema';

export async function listProducts(opts: { categorySlug?: string; q?: string; featured?: boolean } = {}) {
  const conds = [eq(products.status, 'live')];
  if (opts.featured) conds.push(eq(products.featured, true));

  const rows = await db
    .select({
      id: products.id, slug: products.slug, name: products.name,
      shortDesc: products.shortDesc, featured: products.featured,
      categoryName: categories.name, categorySlug: categories.slug,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...conds, opts.categorySlug ? eq(categories.slug, opts.categorySlug) : undefined,
      opts.q ? or(ilike(products.name, `%${opts.q}%`), ilike(products.shortDesc, `%${opts.q}%`)) : undefined))
    .orderBy(desc(products.createdAt));

  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];

  const [imgs, vars] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, ids)),
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)),
  ]);

  return rows.map((r) => {
    const vi = vars.filter((v) => v.productId === r.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const im = imgs.filter((i) => i.productId === r.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const cheapestVariant = vi.reduce<(typeof vi)[number] | null>(
      (cheapest, variant) => !cheapest || variant.priceCents < cheapest.priceCents ? variant : cheapest,
      null,
    );
    return {
      ...r,
      primaryImage: im[0]?.url ?? null,
      priceFromCents: cheapestVariant?.priceCents ?? 0,
      compareAtFromCents: cheapestVariant?.compareAtCents ?? null,
      onSpecial: vi.some((variant) => variant.compareAtCents != null),
      inStock: vi.some((v) => v.stockQty > 0),
    };
  });
}

export async function getProductBySlug(slug: string) {
  const [row] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!row) return null;
  const [variants, images, approved] = await Promise.all([
    db.select().from(productVariants).where(eq(productVariants.productId, row.id)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(productImages).where(eq(productImages.productId, row.id)).orderBy(asc(productImages.sortOrder)),
    db.select().from(reviews).where(and(
      eq(reviews.productId, row.id),
      eq(reviews.status, 'approved'),
      isNull(reviews.archivedAt),
    )).orderBy(desc(reviews.createdAt)),
  ]);
  return { ...row, variants, images, reviews: approved };
}