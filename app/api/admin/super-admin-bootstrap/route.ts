import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePermission, isBootstrapAvailable } from '@/lib/rbac';
import { db } from '@/lib/db';
import { roles, staffActivityLogs, staffUserRoles, staffUsers, users } from '@/lib/db/schema';

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  password: z.string().min(12).max(128),
});

const SUPER_ADMIN_EMAIL = 'maphanga1sp@gmail.com';

export async function POST(request: NextRequest) {
  const guard = await requirePermission('staff.update');
  if (!guard.ok) return guard.response;

  if (!(await isBootstrapAvailable())) {
    return NextResponse.json({ error: 'Super Admin setup has already been completed.' }, { status: 409 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Enter a name and a password of at least 12 characters.' }, { status: 400 });

  const [existingUser] = await db.select({ id: users.id }).from(users)
    .where(eq(users.email, SUPER_ADMIN_EMAIL)).limit(1);
  if (existingUser) {
    return NextResponse.json({ error: 'An account already exists for the Super Admin email. Contact the account owner to resolve it.' }, { status: 409 });
  }
  const [superAdminRole] = await db.select({ id: roles.id }).from(roles)
    .where(eq(roles.key, 'super_admin')).limit(1);
  if (!superAdminRole) {
    return NextResponse.json({ error: 'Super Admin role is not initialized. Run the RBAC seed first.' }, { status: 503 });
  }

  const userId = randomUUID();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const createdAt = new Date();
  const statements = [
    db.insert(users).values({
      id: userId,
      email: SUPER_ADMIN_EMAIL,
      name: parsed.data.name,
      passwordHash,
      role: 'superadmin',
      createdAt,
    }),
    db.insert(staffUsers).values({
      userId,
      status: 'active',
      approvedBy: guard.userId,
      approvedAt: createdAt,
    }),
    db.insert(staffUserRoles).values({
      staffUserId: userId,
      roleId: superAdminRole.id,
      assignedBy: guard.userId,
    }),
    db.insert(staffActivityLogs).values({
      actorUserId: guard.userId,
      action: 'bootstrap',
      entity: 'staff_user',
      entityId: userId,
      details: { email: SUPER_ADMIN_EMAIL, role: 'super_admin' },
    }),
  ] as const;
  await db.batch(statements);
  return NextResponse.json({ success: true });
}
