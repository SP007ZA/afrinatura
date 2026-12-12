'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { rands } from '@/lib/utils';
import { getProductImageSrc } from '@/lib/product-image';
import { notifyCartUpdated } from '@/lib/client/cart-events';

type CartItem = { id: string; qty: number; stockQty: number; unitPriceCents: number; discountedUnitPriceCents: number; discountPercent: number; discountCents: number; compareAtCents: number | null; variantName: string; productName: string; productSlug: string; image: string | null };
type Cart = { items: CartItem[]; subtotalCents: number; savingsCents: number };

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  async function load() {
    const response = await fetch('/api/cart');
    if (!response.ok) throw new Error('Unable to load your cart. Please try again.');
    setCart(await response.json());
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Unable to load your cart.'));
  }, []);

  async function update(itemId: string, qty: number) {
    setUpdating(itemId);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, qty }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Unable to update your cart.');
      setCart(result);
      notifyCartUpdated();
      if (qty === 0) setNotice('Item removed from your cart.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your cart.');
    } finally {
      setUpdating(null);
    }
  }

  const itemCount = cart?.items.reduce((total, item) => total + item.qty, 0) ?? 0;

  if (!cart && !error) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>;
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 md:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Almost yours</p>
          <h1 className="mt-1 font-serif text-4xl text-brand">Your cart</h1>
          {cart && <p className="mt-2 text-sm text-stone-600">{itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart</p>}
        </div>
        <Link href="/#shop" className="inline-flex w-fit items-center gap-2 rounded-full border border-brand/20 px-5 py-2.5 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand/5">
          <ArrowLeft className="h-4 w-4" /> Continue shopping
        </Link>
      </div>
      {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {!cart ? <div className="mt-6"><button onClick={() => { setError(''); load().catch((err) => setError(err instanceof Error ? err.message : 'Unable to load your cart.')); }} className="rounded-full bg-brand px-5 py-2.5 font-semibold text-white">Try again</button></div> : null}
      {cart && <>
      {!cart.items.length ? <div className="mt-8 rounded-3xl border border-brand/10 bg-white py-16 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-brand/30" /><p className="mt-4 text-stone-600">Your cart is empty.</p><Link href="/#shop" className="mt-5 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
      </div> : <div className="mt-8 grid gap-8 md:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {cart.items.map((item) => <div key={item.id} className="flex gap-3 rounded-2xl border border-brand/10 bg-white p-3 sm:gap-4 sm:p-4">
            <Link href={`/product/${item.productSlug}`} aria-label={`View ${item.productName}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface sm:h-24 sm:w-24">
              {item.image && <Image unoptimized src={getProductImageSrc(item.image)!} alt={item.productName} width={160} height={160} className="h-full w-full object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/product/${item.productSlug}`} className="font-serif text-lg text-brand hover:underline">{item.productName}</Link>
                  <p className="text-sm text-stone-500">{item.variantName}</p>
                </div>
                <button type="button" disabled={updating !== null} onClick={() => update(item.id, 0)}
                  aria-label={`Remove ${item.productName} from cart`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-stone-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50">
                  {updating === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  <span>{updating === item.id ? 'Removing…' : 'Remove'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center rounded-full border border-brand/15" aria-label={`Quantity for ${item.productName}`}>
                  <button type="button" aria-label="Decrease quantity" disabled={updating !== null || item.qty <= 1}
                    onClick={() => update(item.id, item.qty - 1)} className="p-2 disabled:cursor-not-allowed disabled:opacity-40">
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm" aria-live="polite">
                    {updating === item.id ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : item.qty}
                  </span>
                  <button type="button" aria-label="Increase quantity" disabled={updating !== null || item.qty >= item.stockQty}
                    onClick={() => update(item.id, item.qty + 1)} className="p-2 disabled:cursor-not-allowed disabled:opacity-40">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums">
                  {rands(item.discountedUnitPriceCents * item.qty)}
                  {item.compareAtCents != null && <span className="ml-2 text-sm font-normal text-stone-500 line-through">{rands(item.compareAtCents * item.qty)}</span>}
                  </p>
                  {item.discountPercent > 0 && <p className="mt-1 text-xs font-semibold text-brand">{item.discountPercent}% multi-bottle discount · saved {rands(item.discountCents)}</p>}
                </div>
              </div>
            </div>
          </div>)}
        </div>
        <aside className="h-fit rounded-2xl bg-brand-dark p-6 text-white">
          <h2 className="font-serif text-2xl text-gold-light">Order summary</h2>
          <div className="mt-5 flex justify-between border-t border-white/15 pt-5"><span>Subtotal</span><strong className="tabular-nums">{rands(cart.subtotalCents)}</strong></div>
          {cart.savingsCents > 0 && <div className="mt-3 flex justify-between text-sm text-gold-light"><span>Multi-bottle savings</span><strong className="tabular-nums">−{rands(cart.savingsCents)}</strong></div>}
          <p className="mt-3 text-xs leading-5 text-brand-soft">Shipping options and rates are calculated at checkout.</p>
          <Link href="/checkout" className="mt-6 block rounded-xl bg-gold py-3 text-center font-bold text-ink transition hover:bg-gold-light">Proceed to checkout</Link>
          <Link href="/#shop" className="mt-4 block text-center text-sm font-semibold text-brand-soft underline underline-offset-4 transition hover:text-white">Continue shopping</Link>
        </aside>
      </div>}
      </>}
    </div>
  );
}
