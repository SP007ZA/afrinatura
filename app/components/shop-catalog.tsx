import Link from 'next/link';
import Image from 'next/image';
import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { listProducts } from '@/lib/queries/products';
import { rands } from '@/lib/utils';
import { getProductImageSrc } from '@/lib/product-image';
import { ShopFilters } from '@/shop/shop-filters';

type ShopCatalogProps = {
  initialCategory: string;
  initialQuery: string;
};

export async function ShopCatalog({ initialCategory, initialQuery }: ShopCatalogProps) {
  const [allCategories, products] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    listProducts({ categorySlug: initialCategory, q: initialQuery }),
  ]);
  const visibleCategories = allCategories
    .filter((category) => category.name.trim().toLowerCase() !== "children's category")
    .map(({ id, name, slug }) => ({ id, name, slug }));

  return (
    <section id="shop" className="scroll-mt-24 bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-gold-dark">Shop AfriNatura</p>
            <h2 className="mt-2 font-serif text-3xl text-brand sm:text-4xl">Natural wellness, made for everyday life</h2>
            <p className="mt-3 text-stone-600">Explore thoughtfully selected products for your everyday wellness routine.</p>
          </div>
          <p className="text-sm text-stone-500">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
        </div>

        <ShopFilters
          categories={visibleCategories}
          initialCategory={initialCategory}
          initialQuery={initialQuery}
        />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/product/${product.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-lg"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                <span className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${product.inStock ? 'bg-white/95 text-brand' : 'bg-red-50 text-red-700'}`}>
                  {product.inStock ? 'In stock' : 'Out of stock'}
                </span>
                {product.onSpecial && (
                  <span className="absolute right-3 top-3 z-10 rounded-full bg-red-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                    Special
                  </span>
                )}
                {product.primaryImage ? (
                  <Image
                    unoptimized
                    src={getProductImageSrc(product.primaryImage)!}
                    alt={product.name}
                    width={500}
                    height={625}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="grid h-full place-items-center font-serif text-5xl text-brand/20">Afri</div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-3 sm:p-5">
                {product.categories.length > 0 && (
                  <p className="text-xs font-bold uppercase tracking-wide text-gold-dark">
                    {product.categories[0].name}
                    {product.categories.length > 1 && (
                      <span className="ml-1 font-normal text-stone-400">
                        +{product.categories.length - 1}
                      </span>
                    )}
                  </p>
                )}
                <h3 className="mt-1 font-serif text-base text-brand sm:text-xl">{product.name}</h3>
                <p className="mt-auto pt-3 text-sm font-bold text-ink">
                  From {rands(product.priceFromCents)}
                  {product.compareAtFromCents != null && (
                    <span className="ml-2 font-normal text-stone-500 line-through">{rands(product.compareAtFromCents)}</span>
                  )}
                </p>
                {product.onSpecial && product.shortDesc && (
                  <p className="mt-1 line-clamp-2 text-xs font-medium text-red-700">{product.shortDesc}</p>
                )}
              </div>
            </Link>
          ))}
        </div>

        {!products.length && (
          <div className="mt-8 rounded-2xl border border-dashed border-brand/20 bg-surface/50 py-16 text-center text-stone-500">
            No products match your search. Try another term or choose a different category.
          </div>
        )}
      </div>
    </section>
  );
}