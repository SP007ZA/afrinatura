import { NewsletterForm } from '@/components/newsletter-form';
import { HeroMediaBanner } from '@/components/hero-media-banner';
import { getHeroBanners } from '@/lib/queries/hero-banners';
import { ShopCatalog } from '@/components/shop-catalog';
import { ReviewsCarousel } from '@/components/reviews-carousel';
import { listApprovedReviews } from '@/lib/queries/reviews';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: { searchParams: { category?: string; q?: string } }) {
  const [banners, reviews] = await Promise.all([
    getHeroBanners(),
    listApprovedReviews(12),
  ]);

  return (
    <>
      <HeroMediaBanner banners={banners} />
      <ShopCatalog
        initialCategory={searchParams.category ?? ''}
        initialQuery={searchParams.q ?? ''}
      />

      <section className="border-y border-brand/10 bg-brand-soft/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 sm:px-6 md:grid-cols-4">
          {['Natural ingredients','African Quality','Nationwide delivery','Secure PayFast checkout'].map((label)=>(
            <div key={label} className="px-3 py-6 text-center text-sm font-bold text-brand md:py-8">{label}</div>
          ))}
        </div>
      </section>

      {/* About strip */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-semibold tracking-tight">From the earth, for you.</h2>
          <p className="mt-4 text-lg text-stone-600">
            Afrinatura blends traditional African botanical knowledge with modern formulation care.
            Every product is crafted in small batches, third-party tested, and shipped nationwide.
          </p>
        </div>
      </section>

      <ReviewsCarousel reviews={reviews} />

      <section className="bg-white text-ink">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:flex md:items-center md:justify-between">
          <div><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Stay inspired</p><h2 className="mt-2 font-serif text-3xl">Wellness news in your inbox</h2></div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}