'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { GoogleSignInButton } from '@/components/google-sign-in-button';

function safeNextPath(next?: string) {
  return next?.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

type OkState = { verificationSent: boolean };

export default function RegisterPage({ searchParams }: { searchParams: { next?: string } }) {
  const [error, setError] = useState('');
  const [ok, setOk] = useState<OkState | null>(null);
  const [loading, setLoading] = useState(false);
  const callbackUrl = safeNextPath(searchParams.next);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      });
      const result: { error?: string; verificationSent?: boolean } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error ?? 'Registration failed');
      }
      setOk({ verificationSent: Boolean(result.verificationSent) });
    } catch (registrationError) {
      setError(
        registrationError instanceof Error
          ? registrationError.message
          : 'Registration failed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-3xl border border-brand/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="font-serif text-4xl text-brand">Create account</h1>
        {ok ? (
          <div className="mt-6 space-y-4">
            {ok.verificationSent ? (
              <div className="rounded-xl border border-brand/20 bg-brand-soft/40 p-4">
                <p className="font-semibold text-brand">Check your inbox</p>
                <p className="mt-1 text-sm text-stone-700">
                  We&apos;ve sent a verification link to your email. Click it to confirm
                  your address. You can already sign in — we&apos;ll just remind you on
                  your account page until you verify.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="font-semibold text-amber-900">Account created</p>
                <p className="mt-1 text-sm text-amber-900/90">
                  We couldn&apos;t send the verification email right now. Sign in and use
                  the &ldquo;Resend verification email&rdquo; button on your account page.
                </p>
              </div>
            )}
            <Link
              href={`/login?next=${encodeURIComponent(callbackUrl)}`}
              className="block rounded-lg bg-brand py-3 text-center font-semibold text-white"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <>
            <GoogleSignInButton callbackUrl={callbackUrl} />
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label>
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  autoComplete="name"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
                />
              </label>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
                />
              </label>
              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
              <button
                disabled={loading}
                className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'Creating…' : 'Create account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}