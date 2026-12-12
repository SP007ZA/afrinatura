import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/queries/products';
import { AddToCart } from '@/components/add-to-cart';
import { rands } from '@/lib/utils';
import Link from 'next/link';
import { getProductImageSrc } from '@/lib/product-image';
import { getVolumeDiscountSettings } from '@/lib/queries/volume-discounts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductBySlug(params.slug);
  return p ? { title: p.seoTitle ?? `${p.name} | Afrinatura`, description: p.seoDescription ?? p.shortDesc ?? undefined } : {};
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p) notFound();
  const volumeDiscounts = await getVolumeDiscountSettings();
  const cheapestVariant = p.variants.reduce<(typeof p.variants)[number] | null>(
    (cheapest, variant) => !cheapest || variant.priceCents < cheapest.priceCents ? variant : cheapest,
    null,
  );
  const min = cheapestVariant?.priceCents ?? 0;
  const inStock = p.variants.some((v) => v.stockQty > 0);
  return (
    <div className="mx-auto max-w-7xl px-5 py-6 sm:px-6 md:py-10">
      <nav className="mb-5 text-sm text-stone-500"><Link href="/#shop" className="hover:text-brand">Shop</Link><span className="mx-2">/</span><span className="text-ink">{p.name}</span></nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,.92fr)] lg:items-start">
        <div className="sticky top-24 aspect-[5/5] overflow-hidden rounded-3xl border border-brand/10 bg-surface shadow-sm">
          {p.images[0] ? <Image unoptimized src={getProductImageSrc(p.images[0].url)!} alt={p.images[0].alt ?? p.name} width={900} height={900} className="h-full w-full object-cover" priority /> : <div className="grid h-full place-items-center font-serif text-6xl text-brand/20">AfriNatura</div>}
        </div>
        <div className="md:py-4">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-dark">Natural herbal supplement</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-brand md:text-5xl">{p.name}</h1>
          <p className="mt-4 text-lg leading-7 text-stone-600">{p.shortDesc}</p>
          <p className="mt-5 text-2xl font-bold text-ink">
            From {rands(min)} per item
            {cheapestVariant?.compareAtCents != null && <span className="ml-3 text-lg font-normal text-stone-500 line-through">{rands(cheapestVariant.compareAtCents)}</span>}
          </p>
          {p.variants.some((variant) => variant.compareAtCents != null) && <p className="mt-2 text-sm font-bold uppercase tracking-wide text-red-700">Special</p>}
          <div className="mt-3"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${inStock ? 'bg-brand-soft text-brand' : 'bg-red-50 text-red-700'}`}>{inStock ? 'In stock' : 'Out of stock'}</span></div>
          <AddToCart variants={p.variants} discountSettings={volumeDiscounts} />
          <a href={`https://wa.me/27834985907?text=${encodeURIComponent(`Hello Afrinatura, I would like to buy ${p.name}`)}`} target="_blank" rel="noreferrer" className="mt-3 flex w-full justify-center rounded-xl border border-brand/20 px-5 py-3 font-semibold text-brand hover:bg-brand-soft">Buy on WhatsApp</a>
        </div>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          ['Ingredients', p.ingredientsMd],
          ['Directions', p.directionsMd],
          ['Warnings', p.warningsMd],
        ].map(([title, body]) => <details key={title} open className="rounded-2xl border border-brand/10 bg-white p-5"><summary className="cursor-pointer font-serif text-xl text-brand">{title}</summary><p className="mt-3 text-sm leading-6 text-stone-600">{body || 'Details available on request.'}</p></details>)}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.shortDesc, image: p.images.map((i) => i.url), offers: { '@type': 'AggregateOffer', lowPrice: (min / 100).toFixed(2), priceCurrency: 'ZAR', availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } }) }} />
    </div>
  );
}
