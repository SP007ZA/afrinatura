import { NextResponse } from 'next/server';
import { getShippingSettings } from '@/lib/queries/shipping';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = await getShippingSettings();
  return NextResponse.json(settings, { headers: { 'Cache-Control': 'no-store' } });
}
