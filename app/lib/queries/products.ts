import { and, asc, desc, eq, exists, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories, productCategories, productImages, productVariants, products, reviews } from '@/lib/db/schema';

export async function listProducts(opts: { categorySlug?: string; q?: string; featured?: boolean } = {}) {
  const conds = [eq(products.status, 'live')];
  if (opts.featured) conds.push(eq(products.featured, true));
  if (opts.categorySlug) {
    conds.push(
      exists(
        db.select({ one: sql`1` }).from(productCategories)
          .innerJoin(categories, eq(categories.id, productCategories.categoryId))
          .where(and(
            eq(productCategories.productId, products.id),
            eq(categories.slug, opts.categorySlug),
          ))
      )
    );
  }
  if (opts.q) {
    const search = or(ilike(products.name, `%${opts.q}%`), ilike(products.shortDesc, `%${opts.q}%`));
    if (search) conds.push(search);
  }

  const rows = await db
    .select({
      id: products.id, slug: products.slug, name: products.name,
      shortDesc: products.shortDesc, featured: products.featured,
    })
    .from(products)
    .where(and(...conds))
    .orderBy(desc(products.createdAt));

  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];

  const [imgs, vars, cats] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, ids)),
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)),
    db.select({
      productId: productCategories.productId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
      .from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(inArray(productCategories.productId, ids))
      .orderBy(asc(categories.sortOrder)),
  ]);

  return rows.map((r) => {
    const vi = vars.filter((v) => v.productId === r.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const im = imgs.filter((i) => i.productId === r.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const productCats = cats
      .filter((c) => c.productId === r.id)
      .map(({ id, name, slug }) => ({ id, name, slug }));
    const cheapestVariant = vi.reduce<(typeof vi)[number] | null>(
      (cheapest, variant) => !cheapest || variant.priceCents < cheapest.priceCents ? variant : cheapest,
      null,
    );
    return {
      ...r,
      categories: productCats,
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