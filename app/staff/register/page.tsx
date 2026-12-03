import Link from 'next/link';
import { StaffSignupForm } from '@/components/admin/staff-signup-form';
import { auth } from '@/lib/auth';

export default async function StaffRegisterPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user && (session.user as { id?: string }).id);

  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Staff access</p>
          <h1 className="mt-1 text-3xl font-semibold">Request an Afrinatura staff account</h1>
          <p className="mt-2 text-sm text-stone-600">New accounts receive no admin permissions until a Super Admin reviews and approves the request.</p>
        </div>
        <StaffSignupForm signedIn={signedIn} email={session?.user?.email} />
        <p className="text-sm text-stone-600">Already have an account? <Link href="/login?next=/staff/register" className="font-semibold text-emerald-900">Sign in</Link></p>
      </div>
    </main>
  );
}
