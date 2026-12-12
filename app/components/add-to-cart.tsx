'use client';

import { useState } from 'react';
import { Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { notifyCartUpdated } from '@/lib/client/cart-events';
import { rands } from '@/lib/utils';
import { getDiscountedUnitPriceCents, getVolumeDiscountPercent, type VolumeDiscountSettings } from '@/lib/volume-discounts';

export function AddToCart({ variants, discountSettings }: { variants: { id: string; name: string; priceCents: number; compareAtCents: number | null; stockQty: number }[]; discountSettings: VolumeDiscountSettings }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const variant = variants.find((v) => v.id === variantId);
  const discountPercent = getVolumeDiscountPercent(qty, discountSettings);
  const discountedUnitPriceCents = variant ? getDiscountedUnitPriceCents(variant.priceCents, qty, discountSettings) : 0;

  async function add() {
    if (!variant) return;
    setLoading(true); setMessage('');
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, qty }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok) notifyCartUpdated();
      setMessage(response.ok
        ? 'Added to cart'
        : typeof result?.error === 'string' ? result.error : 'Unable to add item');
    } catch {
      setMessage('Unable to reach the store. Please try again.');
    } finally {
      setLoading(false);
    }
  }
  const maxQty = variant ? Math.min(5, variant.stockQty) : 1;
  return (
    <div className="mt-6 space-y-4">
      {variants.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">Choose size</legend>
          <div className="grid grid-cols-2 gap-2">
            {variants.map((v) => (
              <button key={v.id} type="button" onClick={() => { setVariantId(v.id); setQty((current) => Math.min(current, Math.min(5, v.stockQty) || 1)); }} disabled={v.stockQty < 1} className={`rounded-xl border px-3 py-3 text-left transition ${variantId === v.id ? 'border-brand bg-brand-soft/60 ring-1 ring-brand' : 'border-brand/15 bg-white hover:border-brand/40'} disabled:opacity-45`}>
                <span className="block text-sm font-bold text-ink">{v.name}</span>
                <span className="mt-1 block text-sm text-stone-600">
                  {rands(v.priceCents)} per item
                  {v.compareAtCents != null && <span className="ml-2 text-xs text-stone-500 line-through">{rands(v.compareAtCents)}</span>}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {variant && (
        <div aria-live="polite" className="flex items-center justify-between gap-4 rounded-xl border border-brand/10 bg-brand-soft/30 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-ink">Selected item total</p>
            <p className="mt-0.5 text-xs text-stone-600">
              {qty} × {rands(discountedUnitPriceCents)} per item
              {discountPercent > 0 && <span className="ml-2 font-semibold text-brand">{discountPercent}% bulk discount applied</span>}
              {variant.compareAtCents != null && <span className="ml-2 line-through">{rands(variant.compareAtCents)}</span>}
            </p>
          </div>
          <p className="text-lg font-bold tabular-nums text-brand">{rands(discountedUnitPriceCents * qty)}</p>
        </div>
      )}
      {(discountSettings.twoBottlePercent > 0 || discountSettings.threeBottlePercent > 0) && (
        <p className="text-xs text-stone-600">
          Multi-bottle savings:
          {discountSettings.twoBottlePercent > 0 && ` 2 bottles save ${discountSettings.twoBottlePercent}%`}
          {discountSettings.twoBottlePercent > 0 && discountSettings.threeBottlePercent > 0 ? ';' : ''}
          {discountSettings.threeBottlePercent > 0 && ` 3 or more save ${discountSettings.threeBottlePercent}%`}.
        </p>
      )}
      <div className="grid grid-cols-[104px_1fr] gap-3">
        <div className="flex h-[52px] items-center justify-between rounded-xl border border-brand/20 bg-white px-2">
          <button type="button" onClick={() => setQty((v) => Math.max(1, v - 1))} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-surface" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
          <span className="font-bold">{qty}</span>
          <button type="button" onClick={() => setQty((v) => Math.min(maxQty, v + 1))} disabled={qty >= maxQty} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-surface disabled:opacity-40" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
        </div>
        <button onClick={add} disabled={loading || !variant || variant.stockQty < 1} className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-brand px-5 font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-50">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShoppingBag className="h-5 w-5" />} Add to cart
        </button>
      </div>
      {message && <p className={`text-sm font-semibold ${message === 'Added to cart' ? 'text-brand' : 'text-red-700'}`} role="status">{message}</p>}
    </div>
  );
}
