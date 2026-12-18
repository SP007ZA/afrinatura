'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Star, BadgeCheck } from 'lucide-react';
import type { CarouselReview } from '@/lib/queries/reviews';

export function ReviewsCarousel({ reviews }: { reviews: CarouselReview[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  function scrollBy(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.85), behavior: 'smooth' });
  }

  if (!reviews.length) return null;

  return (
    <section className="bg-surface/40 py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-gold-dark">
              What customers say
            </p>
            <h2 className="mt-2 font-serif text-3xl text-brand sm:text-4xl">
              Loved by our community
            </h2>
          </div>
          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label="Previous reviews"
              className="grid h-10 w-10 place-items-center rounded-full border border-brand/20 bg-white text-brand transition hover:bg-brand-soft"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label="Next reviews"
              className="grid h-10 w-10 place-items-center rounded-full border border-brand/20 bg-white text-brand transition hover:bg-brand-soft"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {reviews.map((r) => (
            <article
              key={r.id}
              className="flex w-80 shrink-0 snap-start flex-col rounded-2xl border border-brand/10 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-1 text-gold-dark" aria-label={`${r.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${n <= r.rating ? 'fill-current' : 'opacity-30'}`}
                  />
                ))}
              </div>
              {r.title ? (
                <h3 className="mt-3 font-serif text-lg leading-snug text-brand">{r.title}</h3>
              ) : null}
              <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-6 text-stone-600 line-clamp-5">
                {r.body}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-brand/10 pt-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">— {r.author}</p>
                  {r.verifiedPurchase ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-emerald-700">
                      <BadgeCheck className="h-3 w-3" /> Verified purchase
                    </p>
                  ) : null}
                </div>
                <Link
                  href={`/product/${r.product.slug}`}
                  className="truncate pl-3 text-right font-medium text-brand hover:underline"
                >
                  {r.product.name}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}