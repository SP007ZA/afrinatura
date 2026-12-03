import { NextRequest, NextResponse } from 'next/server';
import { listProducts } from '@/lib/queries/products';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const products = await listProducts({
    categorySlug: searchParams.get('category') ?? undefined,
    q: searchParams.get('q') ?? undefined,
    featured: searchParams.get('featured') === 'true',
  });
  return NextResponse.json(
    { products },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}