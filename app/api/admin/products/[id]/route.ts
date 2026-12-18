import { NextRequest, NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { products, productImages, productVariants, productCategories } from '@/lib/db/schema';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';
import { productPayloadSchema } from '@/lib/product-validation';
import { revalidateProductPages } from '@/lib/revalidate-product-pages';

const idSchema = z.string().uuid();

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('products.update');
  if (!guard.ok) return guard.response;
  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
  }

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
  if (d.status === 'live' && !guard.access.roleKeys.includes('super_admin')
    && !guard.access.permissionKeys.includes('products.publish')) {
    return NextResponse.json({ error: 'You do not have permission to publish products' }, { status: 403 });
  }

  const [exists] = await db.select({ id: products.id, slug: products.slug }).from(products)
    .where(eq(products.id, params.id)).limit(1);
  if (!exists) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const [conflictingSlug] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.slug, d.slug), ne(products.id, params.id))).limit(1);
  if (conflictingSlug) return NextResponse.json({ error: 'A product with this slug already exists' }, { status: 409 });

  const categoryIds = Array.from(new Set(d.categoryIds ?? []));

  const updateProduct = db.update(products).set({
    name: d.name, slug: d.slug,
    shortDesc: d.shortDesc ?? null, longDesc: d.longDesc ?? null,
    ingredientsMd: d.ingredientsMd ?? null, directionsMd: d.directionsMd ?? null,
    warningsMd: d.warningsMd ?? null, status: d.status, featured: d.featured,
    updatedAt: new Date(),
  }).where(eq(products.id, params.id));
  const deleteVariants = db.delete(productVariants).where(eq(productVariants.productId, params.id));
  const deleteImages = db.delete(productImages).where(eq(productImages.productId, params.id));
  const deleteCategories = db.delete(productCategories).where(eq(productCategories.productId, params.id));
  const insertVariants = db.insert(productVariants).values(d.variants.map((v, i) => ({
    productId: params.id, name: v.name, sku: v.sku ?? null,
    priceCents: v.priceCents, compareAtCents: v.compareAtCents ?? null,
    stockQty: v.stockQty, sortOrder: v.sortOrder ?? i,
  })));
  const insertImages = db.insert(productImages).values(d.images.map((img, i) => ({
    productId: params.id, url: img.url, alt: img.alt ?? d.name, sortOrder: img.sortOrder ?? i,
  })));

  if (categoryIds.length) {
    await db.batch([
      updateProduct, deleteVariants, deleteImages, deleteCategories, insertVariants, insertImages,
      db.insert(productCategories).values(
        categoryIds.map((cid) => ({ productId: params.id, categoryId: cid })),
      ),
    ] as const);
  } else {
    await db.batch([
      updateProduct, deleteVariants, deleteImages, deleteCategories, insertVariants, insertImages,
    ] as const);
  }

  await recordStaffActivity(guard.userId, 'update', 'product', params.id, { slug: d.slug, status: d.status });
  revalidateProductPages([exists.slug, d.slug]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('products.delete');
  if (!guard.ok) return guard.response;
  if (!idSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
  }

  const [deleted] = await db.delete(products).where(eq(products.id, params.id))
    .returning({ id: products.id, slug: products.slug });
  if (!deleted) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'delete', 'product', params.id, { slug: deleted.slug });
  revalidateProductPages([deleted.slug]);
  return NextResponse.json({ ok: true });
}