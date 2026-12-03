import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { CategoryManager } from '@/components/admin/category-manager';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  await requirePagePermission('categories.read');
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
      <CategoryManager initial={rows} />
    </div>
  );
}