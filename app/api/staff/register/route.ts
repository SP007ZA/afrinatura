import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { approvalRequests, staffActivityLogs, staffUsers, users } from '@/lib/db/schema';
import { isBootstrapAvailable } from '@/lib/rbac';
import {
  buildVerifyUrl,
  issueEmailVerificationToken,
} from '@/lib/email-verification';
import { sendEmailVerification } from '@/lib/email';

const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

async function createStaffRequest(userId: string, name: string | null, email: string) {
  if (email.toLowerCase() === 'maphanga1sp@gmail.com' && await isBootstrapAvailable()) {
    return NextResponse.json(
      { error: 'This email is reserved for the protected Super Admin setup.' },
      { status: 403 },
    );
  }
  const [existing] = await db
    .select({ status: staffUsers.status })
    .from(staffUsers)
    .where(eq(staffUsers.userId, userId))
    .limit(1);

  if (existing?.status === 'active') {
    return NextResponse.json(
      { error: 'This account already has active staff access.' },
      { status: 409 },
    );
  }
  if (existing?.status === 'pending') {
    return NextResponse.json({ pending: true });
  }
  if (existing?.status === 'suspended') {
    return NextResponse.json({ error: 'This staff account is suspended.' }, { status: 403 });
  }

  const requestId = randomUUID();
  const createdAt = new Date();
  const statements = existing
    ? [
        db.update(staffUsers)
          .set({ status: 'pending', approvedBy: null, approvedAt: null })
          .where(eq(staffUsers.userId, userId)),
        db.insert(approvalRequests).values({
          id: requestId,
          requestedBy: userId,
          action: 'staff_access',
          resource: 'staff_users',
          resourceId: userId,
          payload: { email, name },
        }),
        db.insert(staffActivityLogs).values({
          actorUserId: userId,
          action: 'request',
          entity: 'staff_access',
          entityId: userId,
        }),
      ] as const
    : [
        db.insert(staffUsers).values({ userId, status: 'pending', createdAt }),
        db.insert(approvalRequests).values({
          id: requestId,
          requestedBy: userId,
          action: 'staff_access',
          resource: 'staff_users',
          resourceId: userId,
          payload: { email, name },
        }),
        db.insert(staffActivityLogs).values({
          actorUserId: userId,
          action: 'request',
          entity: 'staff_access',
          entityId: userId,
        }),
      ] as const;
  await db.batch(statements);
  return NextResponse.json({ pending: true });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;
  if (session?.user && sessionUserId) {
    return createStaffRequest(
      sessionUserId,
      session.user.name ?? null,
      session.user.email ?? '',
    );
  }

  const parsed = signupSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter your name, a valid email, and a password of at least 12 characters.' },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  if (email === 'maphanga1sp@gmail.com') {
    return NextResponse.json(
      { error: 'This email is reserved for the protected Super Admin setup.' },
      { status: 403 },
    );
  }
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existingUser) {
    return NextResponse.json(
      { error: 'An account already uses this email. Sign in first, then submit a staff access request.' },
      { status: 409 },
    );
  }

  const userId = randomUUID();
  const createdAt = new Date();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await db.batch([
    db.insert(users).values({
      id: userId,
      email,
      name: parsed.data.name,
      passwordHash,
      role: 'customer',
      createdAt,
    }),
    db.insert(staffUsers).values({ userId, status: 'pending', createdAt }),
    db.insert(approvalRequests).values({
      requestedBy: userId,
      action: 'staff_access',
      resource: 'staff_users',
      resourceId: userId,
      payload: { email, name: parsed.data.name },
    }),
    db.insert(staffActivityLogs).values({
      actorUserId: userId,
      action: 'request',
      entity: 'staff_access',
      entityId: userId,
    }),
  ]);

  let verificationSent = false;
  try {
    const { token, expiresAt } = await issueEmailVerificationToken(userId);
    await sendEmailVerification(email, {
      name: parsed.data.name,
      verifyUrl: buildVerifyUrl(token),
      expiresAt: expiresAt.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' }),
    });
    verificationSent = true;
  } catch (error) {
    console.error('[staff/register] Failed to send verification email', error);
  }

  return NextResponse.json({ pending: true, verificationSent });
}