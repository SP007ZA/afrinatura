import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { eq, desc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders, users } from '@/lib/db/schema';
import Link from 'next/link';
import { ResendVerificationButton } from '@/components/account/resend-verification-button';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect('/login?next=/account');
  const email = session.user.email!;

  const [user] = await db
    .select({ emailVerified: users.emailVerified, name: users.name })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.email, email))
    .orderBy(desc(orders.createdAt));

  const needsVerification = !user?.emailVerified;

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
      <h1 className="font-serif text-4xl text-brand">My account</h1>
      <p className="mt-2 text-stone-600">{email}</p>

      {needsVerification && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <p className="font-semibold text-amber-900">Please verify your email address</p>
          <p className="mt-1 text-sm text-amber-900/90">
            We sent a verification link to <strong>{email}</strong>. Click it to confirm
            your address. If you didn&apos;t get it, you can send another one below.
          </p>
          <div className="mt-3">
            <ResendVerificationButton />
          </div>
        </div>
      )}

      <h2 className="mt-8 font-serif text-2xl text-brand">Order history</h2>
      <div className="mt-4 space-y-3">
        {rows.map((o) => (
          <Link
            key={o.id}
            href={`/account/orders/${o.id}`}
            className="flex items-center justify-between rounded-xl border border-brand/10 bg-white p-4"
          >
            <span>
              <strong>{o.orderNumber}</strong>
              <span className="block text-sm text-stone-500">
                {o.createdAt.toLocaleDateString('en-ZA')}
              </span>
            </span>
            <span className="font-semibold">R{(o.totalCents / 100).toFixed(2)}</span>
          </Link>
        ))}
        {!rows.length && (
          <p className="rounded-xl border border-dashed p-8 text-center text-stone-500">
            No orders yet.
          </p>
        )}
      </div>
    </div>
  );
}