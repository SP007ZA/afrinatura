import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { roles, staffUserRoles, staffUsers, users } from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/rbac';

export async function GET() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const [staffRows, roleOptions] = await Promise.all([
    db.select({
      userId: staffUsers.userId,
      email: users.email,
      name: users.name,
      status: staffUsers.status,
      createdAt: staffUsers.createdAt,
      roleId: roles.id,
      roleKey: roles.key,
      roleName: roles.name,
    }).from(staffUsers)
      .innerJoin(users, eq(staffUsers.userId, users.id))
      .leftJoin(staffUserRoles, eq(staffUsers.userId, staffUserRoles.staffUserId))
      .leftJoin(roles, eq(staffUserRoles.roleId, roles.id))
      .orderBy(desc(staffUsers.createdAt)),
    db.select({ id: roles.id, key: roles.key, name: roles.name }).from(roles).orderBy(roles.name),
  ]);

  const byUser = new Map<string, {
    userId: string;
    email: string;
    name: string | null;
    status: string;
    createdAt: Date;
    roles: Array<{ id: string; key: string; name: string }>;
  }>();
  for (const row of staffRows) {
    let staff = byUser.get(row.userId);
    if (!staff) {
      staff = {
        userId: row.userId,
        email: row.email,
        name: row.name,
        status: row.status,
        createdAt: row.createdAt,
        roles: [],
      };
      byUser.set(row.userId, staff);
    }
    if (row.roleId && row.roleKey && row.roleName) {
      staff.roles.push({ id: row.roleId, key: row.roleKey, name: row.roleName });
    }
  }
  return NextResponse.json({ staff: [...byUser.values()], roles: roleOptions });
}
