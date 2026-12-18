import { createHash, randomBytes } from 'crypto';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { authTokens, users } from '@/lib/db/schema';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const RESEND_WINDOW_MS = 60 * 60 * 1000;
const RESEND_MAX_PER_WINDOW = 5;

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function buildVerifyUrl(token: string): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '');
  if (!site) {
    throw new Error('NEXT_PUBLIC_SITE_URL is required to build the verification URL');
  }
  return `${site}/verify-email?token=${encodeURIComponent(token)}`;
}

export async function issueEmailVerificationToken(userId: string) {
  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);
  await db.insert(authTokens).values({
    userId,
    purpose: 'email_verify',
    tokenHash,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function canResendVerification(userId: string): Promise<{ allowed: boolean; reason?: string }> {
  const now = Date.now();

  const [recent] = await db
    .select({ createdAt: authTokens.createdAt })
    .from(authTokens)
    .where(and(
      eq(authTokens.userId, userId),
      eq(authTokens.purpose, 'email_verify'),
      gt(authTokens.createdAt, new Date(now - RESEND_COOLDOWN_MS)),
    ))
    .limit(1);
  if (recent) {
    return { allowed: false, reason: 'Please wait a minute before requesting another email.' };
  }

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(authTokens)
    .where(and(
      eq(authTokens.userId, userId),
      eq(authTokens.purpose, 'email_verify'),
      gt(authTokens.createdAt, new Date(now - RESEND_WINDOW_MS)),
    ));
  if ((row?.count ?? 0) >= RESEND_MAX_PER_WINDOW) {
    return { allowed: false, reason: 'Too many verification emails sent. Please try again later.' };
  }

  return { allowed: true };
}

export type VerifyEmailResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'used' };

export async function verifyEmailToken(rawToken: string): Promise<VerifyEmailResult> {
  const tokenHash = hashToken(rawToken);
  const [row] = await db
    .select()
    .from(authTokens)
    .where(and(eq(authTokens.tokenHash, tokenHash), eq(authTokens.purpose, 'email_verify')))
    .limit(1);

  if (!row) return { ok: false, reason: 'invalid' };
  if (row.usedAt) return { ok: false, reason: 'used' };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, reason: 'expired' };

  const [user] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user) return { ok: false, reason: 'invalid' };

  const now = new Date();
  await db.update(authTokens).set({ usedAt: now }).where(eq(authTokens.id, row.id));
  await db.update(users).set({ emailVerified: now }).where(eq(users.id, user.id));
  await db
    .update(authTokens)
    .set({ usedAt: now })
    .where(and(
      eq(authTokens.userId, user.id),
      eq(authTokens.purpose, 'email_verify'),
      isNull(authTokens.usedAt),
    ));

  return { ok: true, userId: user.id, email: user.email };
}