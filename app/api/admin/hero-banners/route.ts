import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import { HERO_BANNERS_SETTING_KEY, heroBannersSchema } from '@/lib/hero-banners';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';

export async function PUT(req: NextRequest) {
  const guard = await requirePermission('content.update');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = heroBannersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid homepage banners' }, { status: 400 });
  }

  await db.insert(siteSettings).values({
    key: HERO_BANNERS_SETTING_KEY,
    value: parsed.data,
  }).onConflictDoUpdate({
    target: siteSettings.key,
    set: { value: parsed.data, updatedAt: new Date() },
  });

  await recordStaffActivity(guard.userId, 'update', 'hero_banners', HERO_BANNERS_SETTING_KEY);
  revalidatePath('/');
  return NextResponse.json({ banners: parsed.data });
}
