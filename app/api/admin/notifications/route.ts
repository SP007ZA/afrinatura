import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { getAdminNotifications } from '@/lib/queries/admin-notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return NextResponse.json(await getAdminNotifications(), {
    headers: { 'Cache-Control': 'private, no-store, max-age=0' },
  });
}
