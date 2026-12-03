import { NextRequest, NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';

const paramsSchema = z.string().uuid();
const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().toLowerCase().min(2).regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().trim().nullable().optional(),
  sortOrder: z.number().int().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('categories.update');
  if (!guard.ok) return guard.response;

  if (!paramsSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid category update', details: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.slug) {
    const [existing] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.slug, parsed.data.slug), ne(categories.id, params.id))).limit(1);
    if (existing) return NextResponse.json({ error: 'A category with this slug already exists' }, { status: 409 });
  }

  const [updated] = await db.update(categories).set(parsed.data)
    .where(eq(categories.id, params.id)).returning();
  if (!updated) return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'update', 'category', params.id);
  return NextResponse.json({ category: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requirePermission('categories.delete');
  if (!guard.ok) return guard.response;

  if (!paramsSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
  }
  const [deleted] = await db.delete(categories).where(eq(categories.id, params.id)).returning({ id: categories.id });
  if (!deleted) return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'delete', 'category', params.id);
  return NextResponse.json({ ok: true });
}
