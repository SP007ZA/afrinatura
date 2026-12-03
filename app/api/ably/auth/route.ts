import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { ADMIN_REALTIME_CHANNEL, getAblyServer } from '@/lib/admin-realtime';

export async function POST() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const clientId = guard.session?.user?.email;
  if (!clientId) return NextResponse.json({ error: 'Admin account has no email address' }, { status: 401 });

  try {
    const tokenRequest = await getAblyServer().auth.createTokenRequest({
      capability: { [ADMIN_REALTIME_CHANNEL]: ['subscribe'] },
      clientId,
      ttl: 30 * 60 * 1000,
    });
    return NextResponse.json(tokenRequest);
  } catch (error) {
    console.error('Unable to create admin realtime token', error);
    return NextResponse.json({ error: 'Realtime service is unavailable' }, { status: 503 });
  }
}
