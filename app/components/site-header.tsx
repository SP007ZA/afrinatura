'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { CART_UPDATED_EVENT } from '@/lib/client/cart-events';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number | null>(null);
  const nav = [
    { href: '/#shop', label: 'Shop' },
    { href: '/about', label: 'About' },
    { href: '/bulk-orders', label: 'Bulk Orders' },
    { href: '/faq', label: 'FAQ' },
  ];

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function refreshCartCount() {
      const currentRequestId = ++requestId;
      try {
        const response = await fetch('/api/cart', { cache: 'no-store' });
        if (!response.ok) throw new Error('Unable to load cart quantity');
        const cart: { items: { qty: number }[] } = await response.json();
        if (active && currentRequestId === requestId) {
          setCartCount(cart.items.reduce((total, item) => total + item.qty, 0));
        }
      } catch (error) {
        if (active && currentRequestId === requestId) {
          console.error('Unable to refresh cart quantity', error);
        }
      }
    }

    const handleCartUpdated = () => {
      void refreshCartCount();
    };

    void refreshCartCount();
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    return () => {
      active = false;
      requestId += 1;
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    };
  }, []);

  const cartLabel = cartCount === null
    ? 'Cart'
    : `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`;

  function cartContents() {
    return (
      <>
        <ShoppingBag className="h-4 w-4" />
        Cart
        {cartCount !== null && cartCount > 0 && (
          <span aria-hidden="true" className="grid min-h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-ink">
            {cartCount}
          </span>
        )}
      </>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-brand/10 bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center" aria-label="Afrinatura home">
          <Image src="/images/afrinatura-logo.png" alt="Afrinatura" width={600} height={198} className="h-16 w-auto object-contain sm:h-20" priority />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-semibold md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-ink transition hover:text-brand">{item.label}</Link>
          ))}
          <Link href="/cart" aria-label={cartLabel} className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-white transition hover:bg-brand-dark">
            {cartContents()}
          </Link>
        </nav>
        <button type="button" onClick={() => setOpen((v) => !v)} className="grid h-11 w-11 place-items-center rounded-full border border-brand/15 md:hidden" aria-expanded={open} aria-label="Toggle navigation">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-brand/10 bg-background px-4 py-4 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {nav.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 font-semibold hover:bg-brand-soft">{item.label}</Link>)}
            <Link href="/cart" aria-label={cartLabel} onClick={() => setOpen(false)} className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white">{cartContents()}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
