import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import {
  categories, productCategories, productImages, products, productVariants,
} from '@/lib/db/schema';
import { asc } from 'drizzle-orm';
import { ProductForm } from '@/components/admin/product-form';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requirePagePermission('products.update');
  const [product] = await db.select().from(products).where(eq(products.id, params.id)).limit(1);
  if (!product) notFound();

  const [cats, images, variants, linkedCategories] = await Promise.all([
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit product</h1>
      <ProductForm
        categories={cats}
        initial={{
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
          primaryImage: images[0]?.url ?? '',
          variants: variants.map((v) => ({
            name: v.name,
            sku: v.sku ?? '',
            priceRands: v.priceCents / 100,
            compareAtRands: v.compareAtCents == null ? '' as const : v.compareAtCents / 100,
            stockQty: v.stockQty,
          })),
        }}
      />
    </div>
  );
}