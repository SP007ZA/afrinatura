import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { staffUsers, users } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  const userId = session?.user && 'id' in session.user
    ? (session.user as { id?: string }).id
    : undefined;

  if (!userId) {
    return NextResponse.json({ status: 'unauthenticated' }, { status: 401 });
  }

  const [user] = await db
    .select({ emailVerified: users.emailVerified })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const [staff] = await db
    .select({ status: staffUsers.status })
    .from(staffUsers)
    .where(eq(staffUsers.userId, userId))
    .limit(1);

  if (!staff) {
    return NextResponse.json({
      status: 'not-staff',
      emailVerified: Boolean(user?.emailVerified),
    });
  }

  return NextResponse.json({
    status: staff.status,
    emailVerified: Boolean(user?.emailVerified),
  });
}