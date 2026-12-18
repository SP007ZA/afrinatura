'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Star } from 'lucide-react';

type Item = {
  productId: string;
  productName: string;
  variantName: string | null;
  imageSrc: string | null;
  alreadyReviewed: boolean;
};

export function ReviewOrderForm({
  orderNumber,
  items,
  initialRating,
}: {
  orderNumber: string;
  items: Item[];
  initialRating: number | null;
}) {
  return (
    <div className="space-y-6">
      {items.map((item) => (
        <ReviewItemCard
          key={item.productId}
          orderNumber={orderNumber}
          item={item}
          initialRating={initialRating}
        />
      ))}
    </div>
  );
}

function ReviewItemCard({
  orderNumber,
  item,
  initialRating,
}: {
  orderNumber: string;
  item: Item;
  initialRating: number | null;
}) {
  const [rating, setRating] = useState<number>(initialRating ?? 0);
  const [hover, setHover] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (item.alreadyReviewed && !submitted) {
    return (
      <div className="rounded-2xl border border-brand/10 bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
            {item.imageSrc && (
              <Image unoptimized src={item.imageSrc} alt={item.productName} width={64} height={64} className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{item.productName}</p>
            {item.variantName && <p className="text-sm text-stone-500">{item.variantName}</p>}
            <p className="mt-2 inline-flex items-center gap-1 text-sm text-emerald-700">
              You&apos;ve already reviewed this product from this order.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="font-semibold text-emerald-900">Thanks for your review!</p>
        <p className="mt-1 text-sm text-emerald-800">
          {item.productName} — your feedback will appear once approved.
        </p>
      </div>
    );
  }

  async function submit() {
    if (rating < 1) {
      setError('Pick a star rating first.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: item.productId,
          orderNumber,
          rating,
          title: title.trim() || undefined,
          body: body.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.error === 'string' ? data.error : 'Unable to submit your review.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Unable to reach the store. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = !submitting && rating >= 1 && body.trim().length >= 10;

  return (
    <div className="rounded-2xl border border-brand/10 bg-white p-5">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
          {item.imageSrc && (
            <Image unoptimized src={item.imageSrc} alt={item.productName} width={64} height={64} className="h-full w-full object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{item.productName}</p>
          {item.variantName && <p className="text-sm text-stone-500">{item.variantName}</p>}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium text-ink">Your rating</p>
        <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="rounded p-1 hover:bg-amber-50"
            >
              <Star
                className={`h-7 w-7 ${
                  n <= (hover || rating) ? 'fill-amber-500 text-amber-500' : 'text-stone-300'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <label className="block text-sm font-medium text-ink">
          Title <span className="text-stone-400">(optional)</span>
        </label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Great product!"
          className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-2"
        />
      </div>

      <div className="mt-4">
        <label className="block text-sm font-medium text-ink">Your review</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Tell us what you think… (at least 10 characters)"
          className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-2"
        />
        <p className="mt-1 text-xs text-stone-500">
          {body.trim().length}/10 minimum
        </p>
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={!canSubmit}
        className="mt-4 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : 'Submit review'}
      </button>
    </div>
  );
}