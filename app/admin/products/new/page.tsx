import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { ProductForm } from '@/components/admin/product-form';
import { requirePagePermission } from '@/lib/rbac';


export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requirePagePermission('products.create');
  const cats = await db.select({ id: categories.id, name: categories.name })
    .from(categories).orderBy(asc(categories.sortOrder));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">New product</h1>
      <ProductForm categories={cats} />
    </div>
  );
}