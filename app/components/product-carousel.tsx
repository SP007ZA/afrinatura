import Link from 'next/link';
import { rands } from '@/lib/utils';
import { getProductImageSrc } from '@/lib/product-image';

type P = {
  slug: string; name: string; shortDesc: string | null;
  primaryImage: string | null; priceFromCents: number; compareAtFromCents: number | null; onSpecial: boolean; inStock: boolean;
};

export function ProductCarousel({ products }: { products: P[] }) {
  if (!products.length) return null;
  const doubled = [...products, ...products];
  return (
    <div className="overflow-hidden">
      <div className="flex gap-6 w-max animate-marquee">
        {doubled.map((p, i) => (
          <Link key={`${p.slug}-${i}`} href={`/product/${p.slug}`} className="w-64 shrink-0 group">
            <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-50 to-amber-50 grid place-items-center text-emerald-900/30 text-4xl font-serif">
              {p.primaryImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getProductImageSrc(p.primaryImage) ?? ''} alt={p.name} className="w-full h-full object-cover" />
              ) : 'afri'}
            </div>
            <div className="mt-3">
              <p className="font-medium text-stone-900 group-hover:text-emerald-800">{p.name}</p>
              <p className="text-sm text-stone-500 line-clamp-2">{p.shortDesc}</p>
              <p className="mt-1 text-sm font-semibold">
                From {rands(p.priceFromCents)}
                {p.compareAtFromCents != null && <span className="ml-2 text-xs font-normal text-stone-500 line-through">{rands(p.compareAtFromCents)}</span>}
                {!p.inStock && <span className="ml-2 text-xs text-red-600">Out of stock</span>}
              </p>
              {p.onSpecial && <p className="mt-1 text-xs font-bold uppercase tracking-wide text-red-700">Special</p>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}