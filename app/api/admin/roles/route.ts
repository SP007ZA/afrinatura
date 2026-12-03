import { randomUUID } from 'node:crypto';
import { and, eq, inArray, notExists } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { permissions, rolePermissions, roles, staffActivityLogs, staffUserRoles } from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/rbac';

const createSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{2,49}$/),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).default(''),
});

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240),
  permissionIds: z.array(z.string().uuid()).max(100),
});

export async function GET() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const [roleRows, permissionRows, mappings] = await Promise.all([
    db.select().from(roles).orderBy(roles.name),
    db.select().from(permissions).orderBy(permissions.module, permissions.action),
    db.select({ roleId: rolePermissions.roleId, permissionId: rolePermissions.permissionId }).from(rolePermissions),
  ]);
  const permissionsByRole = new Map<string, string[]>();
  for (const mapping of mappings) {
    const assigned = permissionsByRole.get(mapping.roleId) ?? [];
    assigned.push(mapping.permissionId);
    permissionsByRole.set(mapping.roleId, assigned);
  }
  return NextResponse.json({
    roles: roleRows.map((role) => ({
      ...role,
      permissionIds: permissionsByRole.get(role.id) ?? [],
    })),
    permissions: permissionRows,
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid role key, name, and description.' }, { status: 400 });

  const [existing] = await db.select({ id: roles.id }).from(roles).where(eq(roles.key, parsed.data.key)).limit(1);
  if (existing) return NextResponse.json({ error: 'That role key is already in use.' }, { status: 409 });

  const roleId = randomUUID();
  await db.batch([
    db.insert(roles).values({ id: roleId, ...parsed.data, isSystem: false }),
    db.insert(staffActivityLogs).values({
      actorUserId: guard.userId,
      action: 'create',
      entity: 'role',
      entityId: roleId,
      details: { key: parsed.data.key, name: parsed.data.name },
    }),
  ]);
  return NextResponse.json({ success: true, id: roleId }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const roleId = request.nextUrl.searchParams.get('id');
  if (!roleId || !z.string().uuid().safeParse(roleId).success) {
    return NextResponse.json({ error: 'A valid role ID is required.' }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid role update.' }, { status: 400 });

  const [role] = await db.select({ id: roles.id, key: roles.key }).from(roles).where(eq(roles.id, roleId)).limit(1);
  if (!role) return NextResponse.json({ error: 'Role not found.' }, { status: 404 });
  if (role.key === 'super_admin') {
    return NextResponse.json({ error: 'The Super Admin role is fixed and cannot be edited.' }, { status: 400 });
  }

  const permissionIds = [...new Set(parsed.data.permissionIds)];
  const validPermissions = permissionIds.length
    ? await db.select({ id: permissions.id }).from(permissions).where(inArray(permissions.id, permissionIds))
    : [];
  if (validPermissions.length !== permissionIds.length) {
    return NextResponse.json({ error: 'One or more selected permissions no longer exist.' }, { status: 400 });
  }

  const updateRole = db.update(roles).set({
    name: parsed.data.name,
    description: parsed.data.description,
  }).where(eq(roles.id, roleId));
  const clearPermissions = db.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
  const logAction = db.insert(staffActivityLogs).values({
    actorUserId: guard.userId,
    action: 'update',
    entity: 'role',
    entityId: roleId,
    details: { permissionIds, name: parsed.data.name },
  });
  if (permissionIds.length) {
    await db.batch([
      updateRole,
      clearPermissions,
      db.insert(rolePermissions).values(permissionIds.map((permissionId) => ({ roleId, permissionId }))),
      logAction,
    ]);
  } else {
    await db.batch([updateRole, clearPermissions, logAction]);
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const roleId = request.nextUrl.searchParams.get('id');
  if (!roleId || !z.string().uuid().safeParse(roleId).success) {
    return NextResponse.json({ error: 'A valid role ID is required.' }, { status: 400 });
  }

  const [role] = await db.select({ id: roles.id, key: roles.key, isSystem: roles.isSystem })
    .from(roles).where(eq(roles.id, roleId)).limit(1);
  if (!role) return NextResponse.json({ error: 'Role not found.' }, { status: 404 });
  if (role.isSystem || role.key === 'super_admin') {
    return NextResponse.json({ error: 'Built-in roles cannot be deleted.' }, { status: 400 });
  }

  const [deleted] = await db.delete(roles)
    .where(and(
      eq(roles.id, roleId),
      notExists(db.select({ id: staffUserRoles.staffUserId })
        .from(staffUserRoles).where(eq(staffUserRoles.roleId, roleId))),
    ))
    .returning({ id: roles.id });
  if (!deleted) {
    return NextResponse.json({ error: 'Remove this role from all staff accounts before deleting it.' }, { status: 409 });
  }
  await db.insert(staffActivityLogs).values({
    actorUserId: guard.userId,
    action: 'delete',
    entity: 'role',
    entityId: roleId,
    details: { key: role.key },
  });
  return NextResponse.json({ success: true });
}
