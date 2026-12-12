import { redirect } from 'next/navigation';

export default function ShopPage({ searchParams }: { searchParams: { category?: string; q?: string } }) {
  const params = new URLSearchParams();
  if (searchParams.q?.trim()) params.set('q', searchParams.q.trim());
  if (searchParams.category) params.set('category', searchParams.category);
  const query = params.toString();

  redirect(`${query ? `/?${query}` : '/'}#shop`);
}
