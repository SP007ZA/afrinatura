'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getProductImageSrc } from '@/lib/product-image';
import type { HeroBanner } from '@/lib/hero-banners';

export function HeroMediaBanner({ banners }: { banners: HeroBanner[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [loadedBanner, setLoadedBanner] = useState<{ id: string; src: string } | null>(null);

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, banners.length - 1)));
  }, [banners.length]);

  useEffect(() => {
    if (banners.length < 2 || paused || hovered || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % banners.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [banners.length, hovered, paused]);

  if (!banners.length) return null;

  const banner = banners[activeIndex] ?? banners[0];
  if (!banner) return null;
  const imageSrc = getProductImageSrc(banner.imageUrl);
  const imageLoaded = loadedBanner?.id === banner.id && loadedBanner.src === imageSrc;
  const bannerHref = banner.linkUrl === '/shop' ? '/#shop' : banner.linkUrl;
  const isExternalLink = bannerHref.startsWith('https://');
  const linkLabel = banner.linkLabel.trim().toLowerCase() === 'shop now' ? 'Shop' : banner.linkLabel;
  const buttonClassName = `inline-flex items-center rounded-full bg-gold px-6 py-3 font-semibold text-ink transition hover:bg-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${imageLoaded ? 'focus-visible:outline-white' : 'focus-visible:outline-brand'}`;

  return (
    <section
      role="region"
      aria-label="Homepage promotional banners"
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative isolate min-h-[520px] overflow-hidden sm:min-h-[580px] lg:min-h-[640px] ${imageLoaded ? 'bg-brand-dark text-white sm:bg-white' : 'bg-white text-brand-dark'}`}
      style={{
        backgroundImage: imageLoaded ? 'none' : "url('/images/afrinatura-logo.png')",
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'min(85vw, 900px) auto',
      }}
    >
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${activeIndex + 1} of ${banners.length}: ${banner.title}`}
        aria-live="off"
        className="grid sm:block"
      >
        <div key={banner.id} className="relative row-start-2 animate-banner-fade sm:absolute sm:inset-0">
          {imageSrc && (
            <Image
              src={imageSrc}
              alt={banner.imageAlt}
              width={1600}
              height={900}
              unoptimized
              priority={activeIndex === 0}
              sizes="100vw"
              className="h-auto w-full sm:absolute sm:inset-0 sm:h-full sm:object-cover"
              onLoad={() => setLoadedBanner({ id: banner.id, src: imageSrc })}
              onError={() => setLoadedBanner(null)}
            />
          )}
        </div>

        <div className="contents sm:relative sm:mx-auto sm:flex sm:min-h-[580px] sm:max-w-7xl sm:items-center sm:px-6 sm:py-24 lg:min-h-[640px]">
          <div className="contents sm:block sm:max-w-2xl sm:pb-12">
            <div className={`row-start-1 px-6 pb-6 pt-10 sm:p-0 ${imageLoaded ? '' : 'invisible'}`}>
              <p className={`text-sm font-bold uppercase tracking-[0.24em] ${imageLoaded ? 'text-gold-light' : 'text-gold-dark'}`}>{banner.title}</p>
              <h1 className={`mt-4 font-serif text-4xl leading-tight tracking-tight sm:text-5xl md:text-6xl ${imageLoaded ? 'text-white' : 'text-brand-dark'}`}>
                {banner.heading}
              </h1>
              {banner.description && <p className={`mt-6 max-w-xl text-lg leading-7 ${imageLoaded ? 'text-white/90' : 'text-stone-700'}`}>{banner.description}</p>}
            </div>
            <div className={`row-start-3 flex flex-wrap gap-3 px-6 pt-6 sm:mt-8 sm:p-0 ${banners.length > 1 ? 'pb-24' : 'pb-10'} ${imageLoaded ? '' : 'invisible'}`}>
              {isExternalLink ? (
                <a href={bannerHref} target="_blank" rel="noopener noreferrer" className={buttonClassName}>
                  {linkLabel}
                </a>
              ) : (
                <Link href={bannerHref} className={buttonClassName}>
                  {linkLabel}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {banners.length > 1 && (
        <div className={`absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2 backdrop-blur-sm ${imageLoaded ? 'bg-black/35' : 'bg-white/90 shadow-sm'}`}>
          <button type="button" onClick={() => setActiveIndex((current) => (current - 1 + banners.length) % banners.length)}
            aria-label="Show previous banner" className={`rounded-full p-1.5 ${imageLoaded ? 'text-white hover:bg-white/15' : 'text-brand hover:bg-brand/10'}`}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          {banners.map((item, index) => (
            <button key={item.id} type="button" onClick={() => setActiveIndex(index)}
              aria-label={`Show banner ${index + 1}`} aria-current={index === activeIndex}
              className={`h-2.5 rounded-full transition-all ${index === activeIndex ? 'w-6 bg-gold-light' : `w-2.5 ${imageLoaded ? 'bg-white/70 hover:bg-white' : 'bg-brand/30 hover:bg-brand/60'}`}`} />
          ))}
          <button type="button" onClick={() => setActiveIndex((current) => (current + 1) % banners.length)}
            aria-label="Show next banner" className={`rounded-full p-1.5 ${imageLoaded ? 'text-white hover:bg-white/15' : 'text-brand hover:bg-brand/10'}`}>
            <ChevronRight className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => setPaused((current) => !current)}
            aria-label={paused ? 'Play banner slideshow' : 'Pause banner slideshow'}
            className={`rounded-full p-1.5 ${imageLoaded ? 'text-white hover:bg-white/15' : 'text-brand hover:bg-brand/10'}`}>
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      )}
    </section>
  );
}