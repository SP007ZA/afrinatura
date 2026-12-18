import Link from 'next/link';
import { verifyEmailToken } from '@/lib/email-verification';

export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = searchParams.token?.trim() ?? '';
  if (!token) {
    return (
      <VerifyShell
        tone="error"
        title="Verification link missing"
        message="Open the link from your email, or request a new one from your account page."
      />
    );
  }

  const result = await verifyEmailToken(token);
  if (result.ok) {
    return (
      <VerifyShell
        tone="success"
        title="Email verified"
        message="Thanks — your email address is confirmed. You can now sign in."
        showSignIn
      />
    );
  }

  const messages: Record<typeof result.reason, string> = {
    invalid: 'This verification link is not valid. Request a new one from your account page.',
    expired: 'This verification link has expired. Request a new one from your account page.',
    used: 'This verification link has already been used. Sign in to continue.',
  };
  return (
    <VerifyShell
      tone="error"
      title="Verification link invalid"
      message={messages[result.reason]}
    />
  );
}

function VerifyShell({
  title, message, tone, showSignIn,
}: {
  title: string;
  message: string;
  tone: 'success' | 'error';
  showSignIn?: boolean;
}) {
  const icon = tone === 'success' ? '✓' : '!';
  const iconBg = tone === 'success' ? 'bg-brand-soft text-brand' : 'bg-red-50 text-red-700';
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-3xl ${iconBg}`}>
        {icon}
      </div>
      <h1 className="mt-6 font-serif text-4xl text-brand">{title}</h1>
      <p className="mt-3 text-stone-600">{message}</p>
      <div className="mt-6 flex items-center justify-center gap-3">
        {showSignIn ? (
          <Link href="/login" className="inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">
            Sign in
          </Link>
        ) : null}
        <Link href="/" className="inline-block rounded-full border border-brand/20 px-6 py-3 font-semibold text-brand">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}