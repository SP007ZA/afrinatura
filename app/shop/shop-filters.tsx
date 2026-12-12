'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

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
    router.replace(search ? `/?${search}#shop` : '/#shop', { scroll: false });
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
    <>
      <form onSubmit={handleSubmit} className="mt-7 max-w-2xl">
        <div className="flex items-center gap-2 rounded-full border border-brand/15 bg-white p-2 shadow-sm transition focus-within:border-brand/40 focus-within:ring-2 focus-within:ring-brand/10">
          <Search aria-hidden="true" className="ml-3 h-5 w-5 shrink-0 text-stone-400" />
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="min-w-0 flex-1 border-0 bg-transparent px-2 py-3 text-sm text-ink outline-none placeholder:text-stone-400 focus:border-0 focus:outline-none focus:ring-0"
          />
          <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            Search
          </button>
        </div>
      </form>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter by product category">
        <button type="button" aria-pressed={!category} onClick={() => setCategory('')}
          className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${!category ? 'border-brand bg-brand text-white' : 'border-brand/20 bg-white text-brand hover:bg-brand-soft/50'}`}>
          All categories
        </button>
        {categories.map((item) => (
          <button key={item.id} type="button" aria-pressed={category === item.slug} onClick={() => setCategory(item.slug)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${category === item.slug ? 'border-brand bg-brand text-white' : 'border-brand/20 bg-white text-brand hover:bg-brand-soft/50'}`}>
            {item.name}
          </button>
        ))}
      </div>
    </>
  );
}
