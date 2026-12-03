import { NextRequest, NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';

const categorySchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().toLowerCase().min(2).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().nullable().optional(),
  sortOrder: z.number().int().optional(),
}).strict();

export async function GET() {
  const guard = await requirePermission('categories.read');
  if (!guard.ok) return guard.response;

  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return NextResponse.json({ categories: rows });
}

export async function POST(req: NextRequest) {
  const guard = await requirePermission('categories.create');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid category', details: parsed.error.flatten() }, { status: 400 });
  }

  const [existing] = await db.select({ id: categories.id })
    .from(categories).where(eq(categories.slug, parsed.data.slug)).limit(1);
  if (existing) return NextResponse.json({ error: 'A category with this slug already exists' }, { status: 409 });

  const [created] = await db.insert(categories).values({
    ...parsed.data,
    description: parsed.data.description || null,
    sortOrder: parsed.data.sortOrder ?? 0,
  }).returning();
  await recordStaffActivity(guard.userId, 'create', 'category', created.id, { slug: created.slug });
  return NextResponse.json({ category: created }, { status: 201 });
}
