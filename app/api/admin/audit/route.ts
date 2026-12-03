import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { staffActivityLogs, users } from '@/lib/db/schema';
import { requirePermission } from '@/lib/rbac';

export async function GET() {
  const guard = await requirePermission('audit.read');
  if (!guard.ok) return guard.response;

  const logs = await db.select({
    id: staffActivityLogs.id,
    actorEmail: users.email,
    action: staffActivityLogs.action,
    entity: staffActivityLogs.entity,
    entityId: staffActivityLogs.entityId,
    details: staffActivityLogs.details,
    createdAt: staffActivityLogs.createdAt,
  }).from(staffActivityLogs)
    .leftJoin(users, eq(staffActivityLogs.actorUserId, users.id))
    .orderBy(desc(staffActivityLogs.createdAt))
    .limit(200);
  return NextResponse.json({ logs });
}
