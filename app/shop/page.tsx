import Link from 'next/link';
import Image from 'next/image';
import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { listProducts } from '@/lib/queries/products';
import { rands } from '@/lib/utils';
import { getProductImageSrc } from '@/lib/product-image';
import { ShopFilters } from './shop-filters';

export const dynamic = 'force-dynamic';

export default async function ShopPage({ searchParams }: { searchParams: { category?: string; q?: string } }) {
  const [cats, products] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    listProducts({ categorySlug: searchParams.category, q: searchParams.q }),
  ]);
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 md:py-14">
      <div className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-gold-dark">Afrinatura range</p>
        <h1 className="mt-2 font-serif text-4xl text-brand md:text-5xl">Natural wellness, made for everyday life</h1>
      </div>
      <ShopFilters
        categories={cats.map(({ id, name, slug }) => ({ id, name, slug }))}
        initialCategory={searchParams.category ?? ''}
        initialQuery={searchParams.q ?? ''}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {products.map((p) => (
          <Link key={p.id} href={`/product/${p.slug}`} className="group overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-xl">
            <div className="relative aspect-[4/5] overflow-hidden bg-surface">
              <span className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${p.inStock ? 'bg-white/95 text-brand' : 'bg-red-50 text-red-700'}`}>{p.inStock ? 'In stock' : 'Out of stock'}</span>
              {p.onSpecial && <span className="absolute right-3 top-3 z-10 rounded-full bg-red-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Special</span>}
              {p.primaryImage ? <Image unoptimized src={getProductImageSrc(p.primaryImage)!} alt={p.name} width={500} height={625} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center font-serif text-5xl text-brand/20">Afri</div>}
            </div>
            <div className="p-3 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-gold-dark">{p.categoryName}</p>
              <h2 className="mt-1 font-serif text-base text-brand sm:text-xl">{p.name}</h2>
              <p className="mt-2 text-sm font-bold text-ink">
                From {rands(p.priceFromCents)}
                {p.compareAtFromCents != null && <span className="ml-2 font-normal text-stone-500 line-through">{rands(p.compareAtFromCents)}</span>}
              </p>
              {p.onSpecial && p.shortDesc && <p className="mt-1 line-clamp-2 text-xs font-medium text-red-700">{p.shortDesc}</p>}
            </div>
          </Link>
        ))}
      </div>
      {!products.length && <div className="mt-10 rounded-2xl border border-dashed border-brand/20 bg-white py-16 text-center text-stone-500">No products match your search.</div>}
    </div>
  );
}
