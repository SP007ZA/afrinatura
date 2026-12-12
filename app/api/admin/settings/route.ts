import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';
import { z } from 'zod';
import { shippingVendorsSchema } from '@/lib/shipping';
import { socialLinksSchema } from '@/lib/social-links';
import { volumeDiscountsSchema } from '@/lib/volume-discounts';

export const dynamic = 'force-dynamic';

const settingsSchema = z.record(z.string().min(1), z.unknown());

export async function GET() {
  const guard = await requirePermission('settings.read');
  if (!guard.ok) return guard.response;

  const rows = await db.select().from(siteSettings);
  const map: Record<string, unknown> = {};
  for (const r of rows) map[r.key] = r.value;
  return NextResponse.json(
    { settings: map },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}

export async function PUT(req: NextRequest) {
  const guard = await requirePermission('settings.update');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid settings body' }, { status: 400 });

  if (parsed.data.freeShippingThresholdCents !== undefined) {
    const threshold = z.number().int().min(0).safeParse(parsed.data.freeShippingThresholdCents);
    if (!threshold.success) return NextResponse.json({ error: 'Free-shipping threshold must be a non-negative whole number of cents' }, { status: 400 });
  }
  if (parsed.data.shippingVendors !== undefined) {
    const vendors = shippingVendorsSchema.safeParse(parsed.data.shippingVendors);
    if (!vendors.success) return NextResponse.json({ error: vendors.error.issues[0]?.message ?? 'Invalid shipping vendors' }, { status: 400 });
  }
  if (parsed.data.physicalAddress !== undefined) {
    const address = z.string().max(1000).safeParse(parsed.data.physicalAddress);
    if (!address.success) return NextResponse.json({ error: 'Physical address must be 1000 characters or fewer' }, { status: 400 });
  }
  if (parsed.data.socialLinks !== undefined) {
    const links = socialLinksSchema.safeParse(parsed.data.socialLinks);
    if (!links.success) return NextResponse.json({ error: links.error.issues[0]?.message ?? 'Invalid social media links' }, { status: 400 });
  }
  if (parsed.data.volumeDiscounts !== undefined) {
    const discounts = volumeDiscountsSchema.safeParse(parsed.data.volumeDiscounts);
    if (!discounts.success) return NextResponse.json({ error: discounts.error.issues[0]?.message ?? 'Invalid volume discounts' }, { status: 400 });
  }

  for (const [key, value] of Object.entries(parsed.data)) {
    await db.insert(siteSettings).values({ key, value }).onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedAt: new Date() },
    });
  }
  await recordStaffActivity(guard.userId, 'update', 'site_settings', null, { keys: Object.keys(parsed.data) });
  return NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}