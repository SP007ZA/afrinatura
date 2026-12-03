import { and, eq, inArray } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { approvalRequests, roles, staffActivityLogs, staffUserRoles, staffUsers } from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/rbac';

const schema = z.object({
  status: z.enum(['pending', 'active', 'rejected', 'suspended']),
  roleIds: z.array(z.string().uuid()).max(12),
});

export async function PATCH(request: NextRequest, { params }: { params: { userId: string } }) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid staff access update.' }, { status: 400 });
  if (parsed.data.status === 'active' && parsed.data.roleIds.length === 0) {
    return NextResponse.json({ error: 'Assign at least one role before approving staff access.' }, { status: 400 });
  }
  if (params.userId === guard.userId
    && (parsed.data.status !== 'active' || !parsed.data.roleIds.length)) {
    return NextResponse.json({ error: 'You cannot remove your own active Super Admin access.' }, { status: 400 });
  }

  const roleIds = [...new Set(parsed.data.roleIds)];
  const selectedRoles = roleIds.length
    ? await db.select({ id: roles.id, key: roles.key }).from(roles).where(inArray(roles.id, roleIds))
    : [];
  if (selectedRoles.length !== roleIds.length) {
    return NextResponse.json({ error: 'One or more selected roles no longer exist.' }, { status: 400 });
  }
  if (params.userId === guard.userId && !selectedRoles.some((role) => role.key === 'super_admin')) {
    return NextResponse.json({ error: 'You cannot remove your own Super Admin role.' }, { status: 400 });
  }

  const [staff] = await db.select({ userId: staffUsers.userId }).from(staffUsers)
    .where(eq(staffUsers.userId, params.userId)).limit(1);
  if (!staff) return NextResponse.json({ error: 'Staff account not found.' }, { status: 404 });

  const now = new Date();
  const status = parsed.data.status;
  const updateStaff = db.update(staffUsers).set({
    status,
    approvedBy: status === 'active' ? guard.userId : null,
    approvedAt: status === 'active' ? now : null,
  }).where(eq(staffUsers.userId, params.userId));
  const clearRoles = db.delete(staffUserRoles).where(eq(staffUserRoles.staffUserId, params.userId));
  const updateRequests = db.update(approvalRequests).set({
    status: status === 'active' ? 'approved' : status === 'pending' ? 'pending' : 'rejected',
    approvedBy: status === 'pending' ? null : guard.userId,
    decidedAt: status === 'pending' ? null : now,
  }).where(and(
    eq(approvalRequests.resource, 'staff_users'),
    eq(approvalRequests.resourceId, params.userId),
    eq(approvalRequests.status, 'pending'),
  ));
  const logAction = db.insert(staffActivityLogs).values({
    actorUserId: guard.userId,
    action: status === 'active' ? 'approve' : status,
    entity: 'staff_user',
    entityId: params.userId,
    details: { status, roleIds },
  });

  if (roleIds.length) {
    await db.batch([
      updateStaff,
      clearRoles,
      db.insert(staffUserRoles).values(roleIds.map((roleId) => ({
        staffUserId: params.userId,
        roleId,
        assignedBy: guard.userId,
      }))),
      updateRequests,
      logAction,
    ]);
  } else {
    await db.batch([updateStaff, clearRoles, updateRequests, logAction]);
  }
  return NextResponse.json({ success: true });
}
