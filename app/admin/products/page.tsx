import Link from 'next/link';
import Image from 'next/image';
import { desc, eq, inArray } from 'drizzle-orm';
import { Plus, Pencil } from 'lucide-react';
import { db } from '@/lib/db';
import { products, categories, productCategories, productImages, productVariants } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { DeleteButton } from '@/components/admin/delete-button';
import { getProductImageSrc } from '@/lib/product-image';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requirePagePermission('products.read');
  const rows = await db.select({
    id: products.id, name: products.name, slug: products.slug,
    status: products.status, featured: products.featured,
    createdAt: products.createdAt,
  })
    .from(products)
    .orderBy(desc(products.createdAt));

  const ids = rows.map((r) => r.id);
  const [imgs, vars, cats] = ids.length
    ? await Promise.all([
        db.select().from(productImages).where(inArray(productImages.productId, ids)),
        db.select().from(productVariants).where(inArray(productVariants.productId, ids)),
        db.select({
          productId: productCategories.productId,
          id: categories.id,
          name: categories.name,
        })
          .from(productCategories)
          .innerJoin(categories, eq(categories.id, productCategories.categoryId))
          .where(inArray(productCategories.productId, ids)),
      ])
    : [[], [], []];

  const enriched = rows.map((r) => {
    const myImgs = imgs.filter((i) => i.productId === r.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const myVars = vars.filter((v) => v.productId === r.id);
    const myCats = cats.filter((c) => c.productId === r.id);
    const prices = myVars.map((v) => v.priceCents);
    const stock = myVars.reduce((s, v) => s + v.stockQty, 0);
    return {
      ...r,
      categories: myCats.map(({ id, name }) => ({ id, name })),
      image: myImgs[0]?.url ?? null,
      priceMin: prices.length ? Math.min(...prices) : 0,
      priceMax: prices.length ? Math.max(...prices) : 0,
      stock,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-stone-500 mt-1">{enriched.length} total</p>
        </div>
        <Link href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
          <Plus className="w-4 h-4" /> New product
        </Link>
      </div>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="text-left px-5 py-3">Product</th>
              <th className="text-left px-5 py-3">Categories</th>
              <th className="text-right px-5 py-3">Price</th>
              <th className="text-right px-5 py-3">Stock</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-right px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {enriched.map((p) => (
              <tr key={p.id} className="border-t border-stone-100 hover:bg-stone-50/40">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-md bg-stone-100 overflow-hidden shrink-0">
                      {p.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={getProductImageSrc(p.image) ?? ''} alt={p.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-stone-900">{p.name}</p>
                      <p className="text-xs text-stone-500">/{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  {p.categories.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {p.categories.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700"
                        >
                          {c.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-stone-400">—</span>
                  )}
                </td>
                <td className="px-5 py-3 text-right tabular-nums">
                  {p.priceMin === 0 ? '—' : (
                    p.priceMin === p.priceMax
                      ? `R${(p.priceMin / 100).toFixed(2)}`
                      : `R${(p.priceMin / 100).toFixed(2)} – R${(p.priceMax / 100).toFixed(2)}`
                  )}
                </td>
                <td className="px-5 py-3 text-right tabular-nums">
                  <span className={p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-amber-600' : ''}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    p.status === 'live' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                  }`}>
                    {p.status}
                  </span>
                  {p.featured && <span className="ml-1 inline-flex rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs">featured</span>}
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/products/${p.id}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50">
                      <Pencil className="w-3 h-3" /> Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/products/${p.id}`}
                      confirmText={`Delete "${p.name}"? This cannot be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!enriched.length && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-stone-500">
                  No products yet.{' '}
                  <Link href="/admin/products/new" className="text-emerald-800 font-medium hover:underline">
                    Create your first product →
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}