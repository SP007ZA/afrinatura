import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  products, categories, productCategories, productImages, productVariants,
} from '@/lib/db/schema';
import { ProductForm } from '@/components/admin/product-form';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requirePagePermission('products.update');
  const [product] = await db.select().from(products).where(eq(products.id, params.id)).limit(1);
  if (!product) notFound();

  const [cats, imgs, vars, linkedCategories] = await Promise.all([
    db.select({ id: categories.id, name: categories.name })
      .from(categories)
      .orderBy(asc(categories.sortOrder)),
    db.select().from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(asc(productImages.sortOrder)),
    db.select().from(productVariants)
      .where(eq(productVariants.productId, product.id))
      .orderBy(asc(productVariants.sortOrder)),
    db.select({ categoryId: productCategories.categoryId })
      .from(productCategories)
      .where(eq(productCategories.productId, product.id)),
  ]);

  const initial = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryIds: linkedCategories.map((c) => c.categoryId),
    shortDesc: product.shortDesc ?? '',
    longDesc: product.longDesc ?? '',
    ingredientsMd: product.ingredientsMd ?? '',
    directionsMd: product.directionsMd ?? '',
    warningsMd: product.warningsMd ?? '',
    status: product.status,
    featured: product.featured,
    primaryImage: imgs[0]?.url ?? '',
    variants: vars.length
      ? vars.map((v) => ({
          name: v.name,
          sku: v.sku ?? '',
          priceRands: v.priceCents / 100,
          compareAtRands: v.compareAtCents == null ? '' as const : v.compareAtCents / 100,
          stockQty: v.stockQty,
        }))
      : [{ name: '', sku: '', priceRands: 0, compareAtRands: '' as const, stockQty: 0 }],
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit product</h1>
          <p className="text-sm text-stone-500 mt-1">/{product.slug}</p>
        </div>
      </div>
      <ProductForm categories={cats} initial={initial} />
    </div>
  );
}