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
  const imageSrc = getProductImageSrc(banner.imageUrl);
  const isExternalLink = banner.linkUrl.startsWith('https://');
  const buttonClassName = 'inline-flex items-center rounded-full bg-gold px-6 py-3 font-semibold text-ink transition hover:bg-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <section
      role="region"
      aria-label="Homepage promotional banners"
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative isolate min-h-[520px] overflow-hidden bg-brand-dark text-white sm:min-h-[580px] lg:min-h-[640px]"
    >
      <div key={banner.id} className="absolute inset-0 animate-banner-fade">
        {imageSrc && (
          <Image
            src={imageSrc}
            alt={banner.imageAlt}
            fill
            unoptimized
            priority={activeIndex === 0}
            sizes="100vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-dark/90 via-brand-dark/65 to-brand-dark/20" />
      </div>

      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${activeIndex + 1} of ${banners.length}: ${banner.title}`}
        aria-live="off"
        className="relative mx-auto flex min-h-[520px] max-w-7xl items-center px-6 py-24 sm:min-h-[580px] lg:min-h-[640px]"
      >
        <div className="max-w-2xl pb-12">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-gold-light">{banner.title}</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight sm:text-5xl md:text-6xl">
            {banner.heading}
          </h1>
          {banner.description && <p className="mt-6 max-w-xl text-lg leading-7 text-white/90">{banner.description}</p>}
          {isExternalLink ? (
            <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer" className={`${buttonClassName} mt-8`}>
              {banner.linkLabel}
            </a>
          ) : (
            <Link href={banner.linkUrl} className={`${buttonClassName} mt-8`}>
              {banner.linkLabel}
            </Link>
          )}
        </div>
      </div>

      {banners.length > 1 && (
        <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/35 px-3 py-2 backdrop-blur-sm">
          <button type="button" onClick={() => setActiveIndex((current) => (current - 1 + banners.length) % banners.length)}
            aria-label="Show previous banner" className="rounded-full p-1.5 text-white hover:bg-white/15">
            <ChevronLeft className="h-5 w-5" />
          </button>
          {banners.map((item, index) => (
            <button key={item.id} type="button" onClick={() => setActiveIndex(index)}
              aria-label={`Show banner ${index + 1}`} aria-current={index === activeIndex}
              className={`h-2.5 rounded-full transition-all ${index === activeIndex ? 'w-6 bg-gold-light' : 'w-2.5 bg-white/70 hover:bg-white'}`} />
          ))}
          <button type="button" onClick={() => setActiveIndex((current) => (current + 1) % banners.length)}
            aria-label="Show next banner" className="rounded-full p-1.5 text-white hover:bg-white/15">
            <ChevronRight className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => setPaused((current) => !current)}
            aria-label={paused ? 'Play banner slideshow' : 'Pause banner slideshow'}
            className="rounded-full p-1.5 text-white hover:bg-white/15">
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      )}
    </section>
  );
}
