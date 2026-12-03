import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { permissions, rolePermissions, roles, staffActivityLogs, staffUserRoles, staffUsers } from '@/lib/db/schema';

export const PERMISSION_KEYS = [
  'dashboard.read',
  'products.create', 'products.read', 'products.update', 'products.delete', 'products.publish', 'products.import', 'products.export',
  'categories.create', 'categories.read', 'categories.update', 'categories.delete',
  'brands.create', 'brands.read', 'brands.update', 'brands.delete',
  'orders.read', 'orders.update', 'orders.approve', 'orders.cancel', 'orders.assign', 'orders.export',
  'customers.create', 'customers.read', 'customers.update', 'customers.export', 'customers.view_sensitive_data',
  'inventory.create', 'inventory.read', 'inventory.update', 'inventory.approve', 'inventory.import', 'inventory.export',
  'suppliers.create', 'suppliers.read', 'suppliers.update', 'suppliers.delete',
  'payments.read', 'payments.approve',
  'refunds.create', 'refunds.read', 'refunds.approve',
  'coupons.create', 'coupons.read', 'coupons.update', 'coupons.delete', 'coupons.publish',
  'promotions.create', 'promotions.read', 'promotions.update', 'promotions.delete', 'promotions.publish',
  'reports.read', 'reports.export',
  'staff.create', 'staff.read', 'staff.update', 'staff.approve',
  'roles.create', 'roles.read', 'roles.update', 'roles.manage_permissions',
  'settings.read', 'settings.update', 'settings.approve',
  'reviews.read', 'reviews.update', 'reviews.delete', 'reviews.approve',
  'enquiries.read', 'enquiries.update', 'enquiries.delete',
  'content.read', 'content.update', 'content.publish',
  'media.create', 'media.read', 'media.update', 'media.delete',
  'database.read', 'database.create', 'database.update', 'database.delete',
  'audit.read',
] as const;

export type PermissionKey = typeof PERMISSION_KEYS[number];

export type StaffAccess = {
  active: boolean;
  status: 'pending' | 'active' | 'rejected' | 'suspended' | null;
  roleKeys: string[];
  permissionKeys: string[];
};

export async function getStaffAccess(userId: string): Promise<StaffAccess> {
  const [staff] = await db.select({ status: staffUsers.status })
    .from(staffUsers).where(eq(staffUsers.userId, userId)).limit(1);
  if (!staff) return { active: false, status: null, roleKeys: [], permissionKeys: [] };
  if (staff.status !== 'active') {
    return { active: false, status: staff.status, roleKeys: [], permissionKeys: [] };
  }

  const rows = await db.select({
    roleKey: roles.key,
    permissionKey: permissions.key,
  }).from(staffUserRoles)
    .innerJoin(roles, eq(staffUserRoles.roleId, roles.id))
    .leftJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
    .leftJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(staffUserRoles.staffUserId, userId));

  return {
    active: true,
    status: staff.status,
    roleKeys: [...new Set(rows.map((row) => row.roleKey))],
    permissionKeys: [...new Set(rows.flatMap((row) => row.permissionKey ? [row.permissionKey] : []))],
  };
}

export async function requirePermission(permission: PermissionKey) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) {
    return { ok: false as const, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const access = await getStaffAccess(userId);
  if (!access.active || (!access.roleKeys.includes('super_admin') && !access.permissionKeys.includes(permission))) {
    return { ok: false as const, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { ok: true as const, session, userId, access };
}

export async function requireSuperAdmin() {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) {
    return { ok: false as const, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const access = await getStaffAccess(userId);
  if (!access.active || !access.roleKeys.includes('super_admin')) {
    return { ok: false as const, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { ok: true as const, session, userId, access };
}

export async function requirePagePermission(permission: PermissionKey) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) redirect('/login?next=/admin');
  const access = await getStaffAccess(userId);
  if (!access.active || (!access.roleKeys.includes('super_admin') && !access.permissionKeys.includes(permission))) {
    redirect('/admin/forbidden');
  }
}

export async function requireSuperAdminPage() {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) redirect('/login?next=/admin');
  const access = await getStaffAccess(userId);
  if (!access.active || !access.roleKeys.includes('super_admin')) {
    redirect('/admin/forbidden');
  }
}

export async function recordStaffActivity(
  actorUserId: string,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: Record<string, unknown>,
) {
  await db.insert(staffActivityLogs).values({
    actorUserId,
    action,
    entity,
    entityId: entityId ?? null,
    details: details ?? null,
  });
}

export async function isBootstrapAvailable() {
  const [existing] = await db.select({ userId: staffUserRoles.staffUserId })
    .from(staffUserRoles)
    .innerJoin(roles, eq(staffUserRoles.roleId, roles.id))
    .where(eq(roles.key, 'super_admin'))
    .limit(1);
  return !existing;
}

export async function getRolePermissions(roleId: string) {
  return db.select({
    permissionId: permissions.id,
    key: permissions.key,
  }).from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, roleId));
}
