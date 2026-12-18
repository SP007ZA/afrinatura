import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { products, productImages, productVariants, productCategories } from '@/lib/db/schema';
import { randomUUID } from 'crypto';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';
import { productPayloadSchema } from '@/lib/product-validation';
import { revalidateProductPages } from '@/lib/revalidate-product-pages';

export async function POST(req: NextRequest) {
  const guard = await requirePermission('products.create');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = productPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid product details', details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const [existing] = await db.select({ id: products.id }).from(products)
    .where(eq(products.slug, d.slug)).limit(1);
  if (existing) return NextResponse.json({ error: 'A product with this slug already exists' }, { status: 409 });

  const productId = randomUUID();
  const categoryIds = Array.from(new Set(d.categoryIds ?? []));

  const productInsert = db.insert(products).values({
    id: productId, name: d.name, slug: d.slug,
    shortDesc: d.shortDesc ?? null, longDesc: d.longDesc ?? null,
    ingredientsMd: d.ingredientsMd ?? null, directionsMd: d.directionsMd ?? null,
    warningsMd: d.warningsMd ?? null, status: d.status, featured: d.featured,
  });
  const imagesInsert = db.insert(productImages).values(d.images.map((img, i) => ({
    productId, url: img.url, alt: img.alt ?? d.name, sortOrder: img.sortOrder ?? i,
  })));
  const variantsInsert = db.insert(productVariants).values(d.variants.map((v, i) => ({
    productId, name: v.name, sku: v.sku ?? null, priceCents: v.priceCents,
    compareAtCents: v.compareAtCents ?? null, stockQty: v.stockQty, sortOrder: v.sortOrder ?? i,
  })));

  if (categoryIds.length) {
    await db.batch([
      productInsert, imagesInsert, variantsInsert,
      db.insert(productCategories).values(
        categoryIds.map((cid) => ({ productId, categoryId: cid })),
      ),
    ] as const);
  } else {
    await db.batch([productInsert, imagesInsert, variantsInsert] as const);
  }

  await recordStaffActivity(guard.userId, 'create', 'product', productId, { slug: d.slug });
  revalidateProductPages([d.slug]);
  return NextResponse.json({ ok: true, id: productId }, { status: 201 });
}