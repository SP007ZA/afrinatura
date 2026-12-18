import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import {
  buildVerifyUrl,
  canResendVerification,
  issueEmailVerificationToken,
} from '@/lib/email-verification';
import { sendEmailVerification } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST() {
  const session = await auth();
  const userId = session?.user && 'id' in session.user
    ? (session.user as { id?: string }).id
    : undefined;
  if (!userId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  if (user.emailVerified) return NextResponse.json({ ok: true, alreadyVerified: true });

  const rate = await canResendVerification(userId);
  if (!rate.allowed) return NextResponse.json({ error: rate.reason }, { status: 429 });

  const { token, expiresAt } = await issueEmailVerificationToken(userId);
  const verifyUrl = buildVerifyUrl(token);

  try {
    await sendEmailVerification(user.email, {
      name: user.name,
      verifyUrl,
      expiresAt: expiresAt.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' }),
    });
  } catch (error) {
    console.error('[verify-email/resend] Failed to send email', error);
    return NextResponse.json(
      { error: 'Unable to send verification email. Please try again later.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}