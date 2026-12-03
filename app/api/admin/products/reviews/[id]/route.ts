import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { reviews } from '@/lib/db/schema';
import { publishAdminUpdate } from '@/lib/admin-realtime';
import { requirePermission, recordStaffActivity } from '@/lib/rbac';

const schema = z.object({
  status: z.enum(['pending','approved','rejected']).optional(),
  adminReply: z.string().nullable().optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('reviews.update');
  if (!guard.ok) return guard.response;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  if (parsed.data.status === 'approved' && !guard.access.roleKeys.includes('super_admin')
    && !guard.access.permissionKeys.includes('reviews.approve')) {
    return NextResponse.json({ error: 'You do not have permission to approve reviews' }, { status: 403 });
  }

  if (!Object.keys(parsed.data).length) return NextResponse.json({ error: 'Provide a review update' }, { status: 400 });
  const { archived, ...fields } = parsed.data;
  const update = {
    ...fields,
    ...(archived !== undefined ? { archivedAt: archived ? new Date() : null } : {}),
  };
  const [updated] = await db.update(reviews).set(update)
    .where(eq(reviews.id, params.id)).returning({ id: reviews.id });
  if (!updated) return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'update', 'review', params.id, {
    status: parsed.data.status,
    archived: parsed.data.archived,
  });
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('reviews.delete');
  if (!guard.ok) return guard.response;
  const [deleted] = await db.delete(reviews).where(eq(reviews.id, params.id)).returning({ id: reviews.id });
  if (!deleted) return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'delete', 'review', params.id);
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}