import Link from 'next/link';
import { listProducts } from '@/lib/queries/products';
import { ProductCarousel } from '@/components/product-carousel';
import { NewsletterForm } from '@/components/newsletter-form';
import { HeroMediaBanner } from '@/components/hero-media-banner';
import { getHeroBanners } from '@/lib/queries/hero-banners';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [featured, banners] = await Promise.all([
    listProducts({ featured: true }),
    getHeroBanners(),
  ]);

  return (
    <>
      <HeroMediaBanner banners={banners} />

      {/* Product carousel */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Featured products</h2>
              <p className="mt-2 text-stone-600">A moving look at what we make.</p>
            </div>
            <Link href="/shop" className="text-emerald-800 font-medium hover:underline">
              View all →
            </Link>
          </div>
          <ProductCarousel products={featured} />
        </div>
      </section>

      <section className="border-y border-brand/10 bg-brand-soft/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 sm:px-6 md:grid-cols-4">
          {['Natural ingredients','South African quality','Nationwide delivery','Secure PayFast checkout'].map((label)=>(
            <div key={label} className="px-3 py-6 text-center text-sm font-bold text-brand md:py-8">{label}</div>
          ))}
        </div>
      </section>

      {/* About strip */}
      <section className="py-20 bg-[#fbf9f4]">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-semibold tracking-tight">From the earth, for you.</h2>
          <p className="mt-4 text-lg text-stone-600">
            Afrinatura blends traditional African botanical knowledge with modern formulation care.
            Every product is crafted in small batches, third-party tested, and shipped nationwide.
          </p>
        </div>
      </section>

      <section className="bg-brand-dark text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:flex md:items-center md:justify-between">
          <div><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-light">Stay inspired</p><h2 className="mt-2 font-serif text-3xl">Wellness news in your inbox</h2></div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}