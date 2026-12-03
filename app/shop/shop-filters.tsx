'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type ShopFiltersProps = {
  categories: { id: string; name: string; slug: string }[];
  initialCategory: string;
  initialQuery: string;
};

export function ShopFilters({ categories, initialCategory, initialQuery }: ShopFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams();
    const normalizedQuery = query.trim();

    if (normalizedQuery) params.set('q', normalizedQuery);
    if (category) params.set('category', category);

    const search = params.toString();
    router.replace(search ? `/shop?${search}` : '/shop', { scroll: false });
  }, [category, query, router]);

  useEffect(() => {
    if (query === initialQuery && category === initialCategory) return;

    const timeout = window.setTimeout(applyFilters, 250);
    return () => window.clearTimeout(timeout);
  }, [applyFilters, category, initialCategory, initialQuery, query]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-3 sm:flex-row">
      <input
        type="search"
        name="q"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products"
        className="min-w-0 flex-1 rounded-full border border-brand/20 bg-white px-5 py-3 outline-none focus:border-brand"
      />
      <select
        name="category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
        className="rounded-full border border-brand/20 bg-white px-5 py-3"
      >
        <option value="">All categories</option>
        {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
      </select>
      <button type="submit" className="rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">Search</button>
    </form>
  );
}
