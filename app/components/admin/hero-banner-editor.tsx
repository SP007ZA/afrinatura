'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { ImageUploader } from '@/components/admin/image-uploader';
import { heroBannersSchema, type HeroBanner } from '@/lib/hero-banners';

function createBanner(): HeroBanner {
  return {
    id: crypto.randomUUID(),
    imageUrl: '',
    imageAlt: '',
    title: '',
    heading: '',
    description: '',
    linkLabel: 'Shop now',
    linkUrl: '/shop',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function HeroBannerEditor({ initial }: { initial: HeroBanner[] }) {
  const router = useRouter();
  const [banners, setBanners] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateBanner(id: string, values: Partial<HeroBanner>) {
    setBanners((current) => current.map((banner) => banner.id === id ? { ...banner, ...values } : banner));
    setSaved(false);
  }

  function moveBanner(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= banners.length) return;
    setBanners((current) => {
      const updated = [...current];
      [updated[index], updated[destination]] = [updated[destination], updated[index]];
      return updated;
    });
    setSaved(false);
  }

  async function saveBanners() {
    setError(null);
    setSaved(false);
    const parsed = heroBannersSchema.safeParse(banners);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the banner details and try again.');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/admin/hero-banners', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = isRecord(result) && typeof result.error === 'string'
          ? result.error
          : 'Unable to save homepage banners.';
        throw new Error(message);
      }

      const savedBanners = isRecord(result) ? heroBannersSchema.safeParse(result.banners) : null;
      if (!savedBanners || !savedBanners.success) {
        throw new Error('The server returned an invalid banner list.');
      }
      setBanners(savedBanners.data);
      setSaved(true);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save homepage banners.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); void saveBanners(); }} className="max-w-5xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone-600">
          Upload a wide image for each slide. Banners are resized to 1920px and compressed as WebP before being saved to AWS for faster loading.
        </p>
        <button type="submit" disabled={saving}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-emerald-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saved ? 'Saved' : 'Save banners'}
        </button>
      </div>

      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">Homepage banners saved.</p>}

      {!banners.length && (
        <p className="rounded-md border border-dashed border-stone-300 bg-white px-4 py-8 text-center text-sm text-stone-500">
          No homepage banners yet. Add one to display the hero banner on your homepage.
        </p>
      )}

      {banners.map((banner, index) => (
        <section key={banner.id} className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-stone-800">Banner {index + 1}</h2>
            <div className="flex items-center gap-1">
              <button type="button" aria-label={`Move banner ${index + 1} up`} disabled={index === 0}
                onClick={() => moveBanner(index, -1)}
                className="rounded-md p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-30">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`Move banner ${index + 1} down`} disabled={index === banners.length - 1}
                onClick={() => moveBanner(index, 1)}
                className="rounded-md p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-30">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => {
                setBanners((current) => current.filter((item) => item.id !== banner.id));
                setSaved(false);
              }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            </div>
          </div>

          <ImageUploader
            value={banner.imageUrl || null}
            onChange={(imageUrl) => updateBanner(banner.id, { imageUrl: imageUrl ?? '' })}
            label="Banner image"
            optimizeForBanner
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-stone-700">
              Image description (alt text)
              <input value={banner.imageAlt} onChange={(event) => updateBanner(banner.id, { imageAlt: event.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Title / eyebrow
              <input value={banner.title} onChange={(event) => updateBanner(banner.id, { title: event.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-stone-700 sm:col-span-2">
              Heading
              <input value={banner.heading} onChange={(event) => updateBanner(banner.id, { heading: event.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-stone-700 sm:col-span-2">
              Description
              <textarea rows={3} value={banner.description}
                onChange={(event) => updateBanner(banner.id, { description: event.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Link button text
              <input value={banner.linkLabel} onChange={(event) => updateBanner(banner.id, { linkLabel: event.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Link URL
              <input value={banner.linkUrl} onChange={(event) => updateBanner(banner.id, { linkUrl: event.target.value })}
                placeholder="/shop or https://example.com"
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
          </div>
        </section>
      ))}

      <button type="button" onClick={() => { setBanners((current) => [...current, createBanner()]); setSaved(false); }}
        className="inline-flex items-center gap-2 rounded-md border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50">
        <Plus className="h-4 w-4" /> Add banner
      </button>
    </form>
  );
}
