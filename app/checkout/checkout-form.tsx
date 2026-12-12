'use client';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { getProductImageSrc } from '@/lib/product-image';
import { SA_PROVINCES, shippingFor, shippingSettingsSchema, type ShippingSettings } from '@/lib/shipping';
import type { CustomerAddress } from '@/lib/customer-profile';
import { GoogleSignInButton } from '@/components/google-sign-in-button';
import { rands } from '@/lib/utils';

type CheckoutProfile = {
  name: string | null;
  email: string;
  phone: string | null;
  address: CustomerAddress | null;
};

type CartItem = {
  id: string;
  qty: number;
  unitPriceCents: number;
  discountedUnitPriceCents: number;
  discountPercent: number;
  discountCents: number;
  compareAtCents: number | null;
  variantName: string;
  productName: string;
  productSlug: string;
  image: string | null;
};

type Cart = { items: CartItem[]; subtotalCents: number; savingsCents: number };

export default function CheckoutForm({ profile }: { profile: CheckoutProfile | null }) {
  const [loading, setLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(true);
  const [error, setError] = useState('');
  const [cart, setCart] = useState<Cart | null>(null);
  const [province, setProvince] = useState(profile?.address?.province ?? '');
  const [shippingSettings, setShippingSettings] = useState<ShippingSettings | null>(null);
  const [shippingVendorId, setShippingVendorId] = useState('');
  const [shippingSettingsError, setShippingSettingsError] = useState('');

  async function loadCart() {
    setCartLoading(true);
    try {
      const response = await fetch('/api/cart');
      if (!response.ok) throw new Error('Unable to load your cart. Please try again.');
      setCart(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your cart.');
      setCart(null);
    } finally {
      setCartLoading(false);
    }
  }

  useEffect(() => {
    void loadCart();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadShippingSettings() {
      try {
        const response = await fetch('/api/shipping', { cache: 'no-store' });
        if (!response.ok) throw new Error('Unable to load current shipping options.');
        const result: unknown = await response.json();
        const parsed = shippingSettingsSchema.safeParse(result);
        if (!parsed.success) throw new Error('Shipping options are unavailable. Please try again later.');
        if (active) {
          setShippingSettings(parsed.data);
          setShippingVendorId((current) => parsed.data.shippingVendors.some((vendor) => vendor.id === current)
            ? current
            : parsed.data.shippingVendors[0].id);
        }
      } catch (loadError) {
        if (active) {
          setShippingSettingsError(loadError instanceof Error ? loadError.message : 'Unable to load shipping options.');
        }
      }
    }

    void loadShippingSettings();
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const formData = new FormData(event.currentTarget);
    const body = {
      customerName: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      shippingVendorId,
      address: {
        line1: formData.get('line1'),
        line2: formData.get('line2'),
        suburb: formData.get('suburb'),
        city: formData.get('city'),
        province: formData.get('province'),
        postalCode: formData.get('postalCode'),
      },
      notes: formData.get('notes'),
    };

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof result?.error === 'string' ? result.error : 'Checkout failed. Please review your details and try again.');
        if (response.status === 409) await loadCart();
        return;
      }
      if (typeof result?.payfast?.url !== 'string' || !result.payfast.fields) {
        throw new Error('Payment could not be started. Please try again.');
      }

      const paymentForm = document.createElement('form');
      paymentForm.method = 'POST';
      paymentForm.action = result.payfast.url;
      Object.entries(result.payfast.fields as Record<string, string>).forEach(([name, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = String(value);
        paymentForm.appendChild(input);
      });
      document.body.appendChild(paymentForm);
      paymentForm.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const selectedProvince = SA_PROVINCES.find((item) => item === province);
  const selectedVendor = shippingSettings?.shippingVendors.find((vendor) => vendor.id === shippingVendorId);
  const shippingCents = selectedProvince && cart && selectedVendor && shippingSettings
    ? shippingFor(selectedProvince, cart.subtotalCents, selectedVendor, shippingSettings.freeShippingThresholdCents)
    : null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Secure checkout</p>
          <h1 className="mt-1 font-serif text-4xl text-brand">Delivery & payment</h1>
        </div>
        <Link href="/cart" className="text-sm font-semibold text-brand underline underline-offset-4">Back to cart</Link>
      </div>

      {profile ? (
        <p className="mt-4 rounded-lg border border-brand/10 bg-white px-4 py-3 text-sm text-stone-600">
          Signed in as <strong className="text-brand">{profile.email}</strong>. Your contact and delivery details will be saved for next time.
        </p>
      ) : (
        <div className="mt-4 rounded-lg border border-brand/10 bg-white px-4 py-4">
          <p className="text-sm text-stone-700">Checkout as a guest, or sign in to save your contact and delivery details for next time.</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-brand">
            <Link href="/login?next=/checkout" className="underline underline-offset-4">Sign in</Link>
            <Link href="/register?next=/checkout" className="underline underline-offset-4">Create account</Link>
          </div>
          <GoogleSignInButton callbackUrl="/checkout" />
        </div>
      )}

      {error && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {shippingSettingsError && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{shippingSettingsError}</p>}

      {cartLoading ? (
        <div className="grid min-h-[40vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
      ) : !cart ? (
        <div className="mt-8 rounded-2xl border border-brand/10 bg-white p-6">
          <p className="text-stone-700">We couldn&apos;t load your cart.</p>
          <button type="button" onClick={() => { setError(''); void loadCart(); }} className="mt-4 rounded-full bg-brand px-5 py-2.5 font-semibold text-white">Try again</button>
        </div>
      ) : !cart.items.length ? (
        <div className="mt-8 rounded-2xl border border-brand/10 bg-white p-8 text-center">
          <p className="text-stone-700">Your cart is empty.</p>
          <Link href="/#shop" className="mt-5 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5 rounded-2xl border border-brand/10 bg-white p-5 sm:p-6">
            <h2 className="font-serif text-2xl text-brand">Delivery details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">Full name
                <input required autoComplete="name" name="name" defaultValue={profile?.name ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>Email
                <input required autoComplete="email" name="email" type="email" defaultValue={profile?.email ?? ''}
                  readOnly={Boolean(profile)} className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3 read-only:bg-surface" />
              </label>
              <label>Phone / WhatsApp
                <input required autoComplete="tel" name="phone" type="tel" defaultValue={profile?.phone ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label className="sm:col-span-2">Street address
                <input required autoComplete="address-line1" name="line1" defaultValue={profile?.address?.line1 ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label className="sm:col-span-2">Apartment, unit or building (optional)
                <input autoComplete="address-line2" name="line2" defaultValue={profile?.address?.line2 ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>Suburb
                <input required autoComplete="address-level3" name="suburb" defaultValue={profile?.address?.suburb ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>City / town
                <input required autoComplete="address-level2" name="city" defaultValue={profile?.address?.city ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>Province
                <select required autoComplete="address-level1" name="province" value={province} onChange={(event) => setProvince(event.target.value)} className="mt-1 w-full rounded-lg border border-brand/20 bg-white px-3 py-3">
                  <option value="">Select province</option>
                  {SA_PROVINCES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>Postal code
                <input required autoComplete="postal-code" name="postalCode" inputMode="numeric" defaultValue={profile?.address?.postalCode ?? ''}
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label className="sm:col-span-2">Order notes (optional)
                <textarea name="notes" rows={3} className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
            </div>
          </div>

          <aside className="h-fit rounded-2xl bg-brand-dark p-5 text-white sm:p-6">
            <h2 className="font-serif text-2xl text-gold-light">Your order</h2>
            <ul className="mt-5 space-y-4">
              {cart.items.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white/10">
                    {item.image && <Image unoptimized src={getProductImageSrc(item.image)!} alt={item.productName} fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.productName}</p>
                    <p className="text-xs text-brand-soft">{item.variantName} · Qty {item.qty}</p>
                    {item.discountPercent > 0 && <p className="mt-1 text-xs font-semibold text-gold-light">{item.discountPercent}% multi-bottle discount · saved {rands(item.discountCents)}</p>}
                  </div>
                  <p className="shrink-0 text-right text-sm font-semibold">
                    {rands(item.discountedUnitPriceCents * item.qty)}
                    {item.compareAtCents != null && <span className="ml-2 text-xs font-normal text-brand-soft line-through">{rands(item.compareAtCents * item.qty)}</span>}
                  </p>
                </li>
              ))}
            </ul>
            <fieldset className="mt-5 space-y-2 border-t border-white/15 pt-5">
              <legend className="mb-2 font-semibold">Shipping vendor</legend>
              {!shippingSettings && !shippingSettingsError && <p className="text-sm text-brand-soft">Loading shipping options…</p>}
              {shippingSettings?.shippingVendors.map((vendor) => {
                const vendorRate = selectedProvince && cart
                  ? shippingFor(selectedProvince, cart.subtotalCents, vendor, shippingSettings.freeShippingThresholdCents)
                  : null;
                return (
                  <label key={vendor.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${shippingVendorId === vendor.id ? 'border-gold bg-white/10' : 'border-white/20'}`}>
                    <span className="flex items-center gap-2">
                      <input type="radio" name="shippingVendorId" value={vendor.id} checked={shippingVendorId === vendor.id}
                        onChange={() => setShippingVendorId(vendor.id)} />
                      <span>{vendor.name}</span>
                    </span>
                    <strong>{vendorRate === null ? 'Select province' : vendorRate === 0 ? 'Free' : rands(vendorRate)}</strong>
                  </label>
                );
              })}
            </fieldset>
            <div className="mt-5 space-y-3 border-t border-white/15 pt-5 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><strong>{rands(cart.subtotalCents)}</strong></div>
              {cart.savingsCents > 0 && <div className="flex justify-between text-gold-light"><span>Multi-bottle savings</span><strong>−{rands(cart.savingsCents)}</strong></div>}
              <div className="flex justify-between gap-4"><span>Delivery</span><strong>{shippingCents === null ? 'Select province and vendor' : rands(shippingCents)}</strong></div>
              {shippingCents !== null && <div className="flex justify-between border-t border-white/15 pt-3 text-base"><span>Total</span><strong>{rands(cart.subtotalCents + shippingCents)}</strong></div>}
            </div>
            {shippingSettings && <p className="mt-3 text-xs leading-5 text-brand-soft">Free delivery on orders of {rands(shippingSettings.freeShippingThresholdCents)} or more.</p>}
            <p className="mt-4 text-xs leading-5 text-brand-soft">You&apos;ll continue to PayFast to complete payment. Your cart stays available if you cancel payment.</p>
            <button type="submit" disabled={loading || !selectedProvince || !selectedVendor || !shippingSettings} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 font-bold text-ink hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-50">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Connecting to PayFast…' : 'Pay securely'}
            </button>
          </aside>
        </form>
      )}
    </div>
  );
}
