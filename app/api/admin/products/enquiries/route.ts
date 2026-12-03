import { NextRequest, NextResponse } from 'next/server';
import { desc, eq, and, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { enquiries } from '@/lib/db/schema';
import { requirePermission } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  const guard = await requirePermission('enquiries.read');
  if (!guard.ok) return guard.response;

  const status = new URL(req.url).searchParams.get('status');
  const archived = new URL(req.url).searchParams.get('archived') === 'true';
  const conds: SQL[] = [];
  if (status && status !== 'all') conds.push(eq(enquiries.status, status as any));
  conds.push(archived ? isNotNull(enquiries.archivedAt) : isNull(enquiries.archivedAt));

  const rows = await db.select().from(enquiries)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(enquiries.createdAt))
    .limit(200);

  return NextResponse.json({ enquiries: rows });
}