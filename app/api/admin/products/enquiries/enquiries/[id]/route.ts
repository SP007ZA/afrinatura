import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { enquiries } from '@/lib/db/schema';
import { requirePermission, recordStaffActivity } from '@/lib/rbac';
import { publishAdminUpdate } from '@/lib/admin-realtime';

const schema = z.object({
  status: z.enum(['new','replied','closed']).optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('enquiries.update');
  if (!guard.ok) return guard.response;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  if (!Object.keys(parsed.data).length) return NextResponse.json({ error: 'Provide an enquiry update' }, { status: 400 });

  const update = {
    ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    ...(parsed.data.archived !== undefined ? { archivedAt: parsed.data.archived ? new Date() : null } : {}),
  };
  const [updated] = await db.update(enquiries).set(update)
    .where(eq(enquiries.id, params.id)).returning({ id: enquiries.id });
  if (!updated) return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, parsed.data.status ? 'update' : parsed.data.archived ? 'archive' : 'restore', 'enquiry', params.id);
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('enquiries.delete');
  if (!guard.ok) return guard.response;
  const [deleted] = await db.delete(enquiries).where(eq(enquiries.id, params.id)).returning({ id: enquiries.id });
  if (!deleted) return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'delete', 'enquiry', params.id);
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}