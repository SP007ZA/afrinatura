'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS,
  DEFAULT_SHIPPING_VENDORS,
  SA_PROVINCES,
  shippingVendorsSchema,
  type SAProvince,
  type ShippingVendor,
} from '@/lib/shipping';
import { socialLinksSchema, type SocialLink } from '@/lib/social-links';
import {
  DEFAULT_VOLUME_DISCOUNTS,
  volumeDiscountsSchema,
  type VolumeDiscountSettings,
} from '@/lib/volume-discounts';

type Settings = {
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  physicalAddress: string;
  socialLinks: SocialLink[];
  freeShippingThresholdCents: number;
  shippingVendors: ShippingVendor[];
  volumeDiscounts: VolumeDiscountSettings;
  ga4Id: string;
};

export function SettingsForm({ initial }: { initial: Partial<Settings> }) {
  const router = useRouter();
  const initialVendors = shippingVendorsSchema.safeParse(initial.shippingVendors);
  const initialDiscounts = volumeDiscountsSchema.safeParse(initial.volumeDiscounts);
  const [s, setS] = useState<Settings>({
    contactEmail: initial.contactEmail ?? 'info@afrinatura.co.za',
    contactPhone: initial.contactPhone ?? '+27834985907',
    whatsappNumber: initial.whatsappNumber ?? '+27834985907',
    physicalAddress: initial.physicalAddress ?? '',
    socialLinks: socialLinksSchema.parse(initial.socialLinks ?? []),
    freeShippingThresholdCents: initial.freeShippingThresholdCents ?? DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS,
    shippingVendors: initialVendors.success ? initialVendors.data : DEFAULT_SHIPPING_VENDORS,
    volumeDiscounts: initialDiscounts.success ? initialDiscounts.data : DEFAULT_VOLUME_DISCOUNTS,
    ga4Id: initial.ga4Id ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [physicalAddressDirty, setPhysicalAddressDirty] = useState(false);
  const initialPhysicalAddress = initial.physicalAddress ?? '';
  const previousInitialPhysicalAddress = useRef(initialPhysicalAddress);

  useEffect(() => {
    if (physicalAddressDirty || previousInitialPhysicalAddress.current === initialPhysicalAddress) return;
    previousInitialPhysicalAddress.current = initialPhysicalAddress;
    setS((current) => ({ ...current, physicalAddress: initialPhysicalAddress }));
  }, [initialPhysicalAddress, physicalAddressDirty]);

  function updateVendor(vendorId: string, values: Partial<ShippingVendor>) {
    setS((current) => ({
      ...current,
      shippingVendors: current.shippingVendors.map((vendor) => vendor.id === vendorId ? { ...vendor, ...values } : vendor),
    }));
    setSaved(false);
  }

  function updateRate(vendorId: string, province: SAProvince, value: string) {
    const amount = value.trim() ? Math.round(Number(value) * 100) : -1;
    setS((current) => ({
      ...current,
      shippingVendors: current.shippingVendors.map((vendor) => vendor.id === vendorId
        ? { ...vendor, rates: { ...vendor.rates, [province]: Number.isFinite(amount) ? amount : -1 } }
        : vendor),
    }));
    setSaved(false);
  }

  function updateSocialLink(index: number, values: Partial<SocialLink>) {
    setS((current) => ({
      ...current,
      socialLinks: current.socialLinks.map((link, linkIndex) => linkIndex === index ? { ...link, ...values } : link),
    }));
    setSaved(false);
  }

  async function save() {
    setError(null);
    setSaved(false);
    if (!Number.isInteger(s.freeShippingThresholdCents) || s.freeShippingThresholdCents < 0) {
      setError('Enter a valid free-shipping threshold.');
      return;
    }
    const vendors = shippingVendorsSchema.safeParse(s.shippingVendors);
    if (!vendors.success) {
      setError(vendors.error.issues[0]?.message ?? 'Check the shipping vendor rates.');
      return;
    }
    const socialLinks = socialLinksSchema.safeParse(s.socialLinks);
    if (!socialLinks.success) {
      setError(socialLinks.error.issues[0]?.message ?? 'Check the social media links.');
      return;
    }
    const volumeDiscounts = volumeDiscountsSchema.safeParse(s.volumeDiscounts);
    if (!volumeDiscounts.success) {
      setError(volumeDiscounts.error.issues[0]?.message ?? 'Check the multi-bottle discounts.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...s, shippingVendors: vendors.data, socialLinks: socialLinks.data, volumeDiscounts: volumeDiscounts.data }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Unable to save settings.');
      }
      setSaved(true);
      setPhysicalAddressDirty(false);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save settings.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-6">
      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="font-semibold">Contact</h2>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Contact email</label>
          <input value={s.contactEmail} onChange={(e) => setS({ ...s, contactEmail: e.target.value })}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Phone</label>
          <input value={s.contactPhone} onChange={(e) => setS({ ...s, contactPhone: e.target.value })}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">WhatsApp number</label>
          <input value={s.whatsappNumber} onChange={(e) => setS({ ...s, whatsappNumber: e.target.value })}
            placeholder="+27834985907"
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Physical address (used on Contact page map)</label>
          <textarea value={s.physicalAddress} onChange={(e) => {
            setS({ ...s, physicalAddress: e.target.value });
            setPhysicalAddressDirty(true);
            setSaved(false);
          }} rows={3}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-semibold">Social media links</h2>
          <p className="mt-1 text-xs text-stone-500">These links appear in the storefront footer. Use full http:// or https:// URLs.</p>
        </div>
        {s.socialLinks.map((link, index) => (
          <div key={index} className="grid gap-3 rounded-md border border-stone-200 bg-stone-50/60 p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
            <label className="block text-xs font-medium text-stone-600">
              Platform name
              <input value={link.label} onChange={(event) => updateSocialLink(index, { label: event.target.value })}
                placeholder="Instagram"
                className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900" />
            </label>
            <label className="block text-xs font-medium text-stone-600">
              Profile URL
              <input type="url" value={link.url} onChange={(event) => updateSocialLink(index, { url: event.target.value })}
                placeholder="https://instagram.com/your-profile"
                className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900" />
            </label>
            <button type="button" onClick={() => {
              setS((current) => ({ ...current, socialLinks: current.socialLinks.filter((_, linkIndex) => linkIndex !== index) }));
              setSaved(false);
            }}
              className="inline-flex items-center justify-center gap-1 rounded-md px-3 py-2 text-sm text-red-700 hover:bg-red-50">
              <Trash2 className="h-4 w-4" /> Remove
            </button>
          </div>
        ))}
        <button type="button" disabled={s.socialLinks.length >= 20}
          onClick={() => {
            setS((current) => ({ ...current, socialLinks: [...current.socialLinks, { label: '', url: '' }] }));
            setSaved(false);
          }}
          className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50">
          <Plus className="h-4 w-4" /> Add social media link
        </button>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-semibold">Multi-bottle discounts</h2>
          <p className="mt-1 text-xs text-stone-500">These discounts are calculated and applied by the store backend to each product option quantity.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-stone-600">
            Discount when buying 2 bottles (%)
            <input type="number" min="0" max="99" step="1" value={s.volumeDiscounts.twoBottlePercent}
              onChange={(event) => {
                const value = Number(event.target.value);
                setS((current) => ({ ...current, volumeDiscounts: { ...current.volumeDiscounts, twoBottlePercent: Number.isFinite(value) ? value : 0 } }));
                setSaved(false);
              }}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
          </label>
          <label className="block text-xs font-medium text-stone-600">
            Discount when buying 3 or more bottles (%)
            <input type="number" min="0" max="99" step="1" value={s.volumeDiscounts.threeBottlePercent}
              onChange={(event) => {
                const value = Number(event.target.value);
                setS((current) => ({ ...current, volumeDiscounts: { ...current.volumeDiscounts, threeBottlePercent: Number.isFinite(value) ? value : 0 } }));
                setSaved(false);
              }}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="font-semibold">Shipping</h2>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Free shipping over (Rands)</label>
          <input type="number" min="0" step="0.01" value={s.freeShippingThresholdCents >= 0 ? s.freeShippingThresholdCents / 100 : ''}
            onChange={(e) => setS({ ...s, freeShippingThresholdCents: e.target.value.trim() ? Math.round(Number(e.target.value) * 100) : -1 })}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
          <p className="text-xs text-stone-500 mt-1">Orders at or above this subtotal receive free shipping with any vendor.</p>
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-semibold">Shipping vendors and province rates</h2>
          <p className="mt-1 text-xs text-stone-500">Enter each rate in rands. Customers can choose a vendor during checkout.</p>
        </div>
        {s.shippingVendors.map((vendor) => (
          <div key={vendor.id} className="space-y-4 rounded-md border border-stone-200 bg-stone-50/60 p-4">
            <div className="flex items-end gap-3">
              <label className="block flex-1 text-xs font-medium text-stone-600">
                Vendor name
                <input value={vendor.name} onChange={(event) => updateVendor(vendor.id, { name: event.target.value })}
                  placeholder="Shipping company"
                  className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900" />
              </label>
              <button type="button" disabled={s.shippingVendors.length < 2}
                onClick={() => {
                  setS((current) => ({ ...current, shippingVendors: current.shippingVendors.filter((item) => item.id !== vendor.id) }));
                  setSaved(false);
                }}
                className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SA_PROVINCES.map((province) => {
                const cents = vendor.rates[province];
                return (
                  <label key={province} className="block text-xs font-medium text-stone-600">
                    {province}
                    <div className="mt-1 flex items-center rounded-md border border-stone-300 bg-white px-3">
                      <span className="text-stone-500">R</span>
                      <input type="number" min="0" step="0.01" inputMode="decimal"
                        value={cents >= 0 ? (cents / 100).toFixed(2) : ''}
                        onChange={(event) => updateRate(vendor.id, province, event.target.value)}
                        className="w-full border-0 bg-transparent px-2 py-2 text-sm text-stone-900 outline-none" />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
        <button type="button" onClick={() => {
          setS((current) => ({
            ...current,
            shippingVendors: [...current.shippingVendors, {
              id: crypto.randomUUID(),
              name: '',
              rates: { ...current.shippingVendors[0].rates },
            }],
          }));
          setSaved(false);
        }}
          className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
          <Plus className="h-4 w-4" /> Add shipping vendor
        </button>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="font-semibold">Analytics</h2>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Google Analytics 4 measurement ID</label>
          <input value={s.ga4Id} onChange={(e) => setS({ ...s, ga4Id: e.target.value })}
            placeholder="G-XXXXXXXXXX"
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono" />
        </div>
      </section>

      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">Settings saved.</p>}
      <button type="button" onClick={save} disabled={busy}
        className="inline-flex items-center gap-2 rounded-md bg-emerald-900 text-white px-5 py-2 text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        {saved ? 'Saved ✓' : 'Save settings'}
      </button>
    </div>
  );
}