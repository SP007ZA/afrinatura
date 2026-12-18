import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import {
  buildVerifyUrl,
  issueEmailVerificationToken,
} from '@/lib/email-verification';
import { sendEmailVerification } from '@/lib/email';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid registration details' }, { status: 400 });
  }
  const d = parsed.data;
  const email = d.email.trim().toLowerCase();
  if (email === 'maphanga1sp@gmail.com') {
    return NextResponse.json(
      { error: 'This email is reserved for the protected Super Admin setup.' },
      { status: 403 },
    );
  }

  let userId: string | undefined;
  try {
    const [inserted] = await db
      .insert(users)
      .values({
        name: d.name,
        email,
        passwordHash: await bcrypt.hash(d.password, 10),
        role: 'customer',
      })
      .returning({ id: users.id });
    userId = inserted?.id;
  } catch {
    return NextResponse.json(
      { error: 'An account with this email already exists' },
      { status: 409 },
    );
  }

  let verificationSent = false;
  if (userId) {
    try {
      const { token, expiresAt } = await issueEmailVerificationToken(userId);
      await sendEmailVerification(email, {
        name: d.name,
        verifyUrl: buildVerifyUrl(token),
        expiresAt: expiresAt.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' }),
      });
      verificationSent = true;
    } catch (error) {
      console.error('[auth/register] Failed to send verification email', error);
    }
  }

  return NextResponse.json({ ok: true, verificationSent });
}