'use client';

import { FormEvent, useState } from 'react';
import { signIn, signOut } from 'next-auth/react';
import Link from 'next/link';

export default function StaffLoginPage() {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(event.currentTarget);

    try {
      // 1. Authenticate (credentials check only)
      const result = await signIn('credentials', {
        email: formData.get('email'),
        password: formData.get('password'),
        redirect: false,
      });

      if (result?.error) {
        setError('Email or password is incorrect');
        return;
      }

      // 2. Verify the user is active staff
      let status: string | null = null;
      let emailVerified = false;


      try {
        const res = await fetch('/api/staff/me', { cache: 'no-store' });
        const data = await res.json().catch(() => null);
        status = typeof data?.status === 'string' ? data.status : null;
        emailVerified = Boolean(data?.emailVerified);
      } catch {
        // Network failure — we'll fall through to the generic message below
      }

            if (status === 'active') {
        if (emailVerified) {
          window.location.href = '/admin';
          return;
        }
        await signOut({ redirect: false });
        setError(
          'Your staff access is approved, but your email address is not verified yet. ' +
          'Please click the link in the verification email we sent you, then sign in again.',
        );
        return;
      }

      // Not active staff — sign them back out so their customer session doesn't linger
      await signOut({ redirect: false });

      if (status === 'pending') {
        setError(
          emailVerified
            ? 'Your staff access is still pending approval. You will be notified once an admin approves your account.'
            : 'Your staff access is still pending approval, and your email address is not verified yet. Please click the link in the verification email we sent you.',
        );
      } else if (status === 'rejected') {
        setError(
          'Your staff access request was rejected. Contact an administrator for more information.',
        );
      } else if (status === 'suspended') {
        setError(
          'Your staff account has been suspended. Contact an administrator for more information.',
        );
      } else if (status === 'not-staff') {
        setError(
          'This account does not have staff access. Only approved staff accounts can sign in here.',
        );
      } else {
        setError('Unable to verify your staff access. Please try again.');
      }
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-3xl border border-brand/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">
          Staff portal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-brand">Staff sign in</h1>
        <p className="mt-2 text-sm text-stone-600">
          For approved Afrinatura staff only. Customers should use the{' '}
          <Link
            href="/login"
            className="font-semibold text-brand underline underline-offset-2"
          >
            customer login
          </Link>
          .
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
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
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
            />
          </label>
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in as staff'}
          </button>
        </form>

        <div className="mt-5 space-y-2 border-t border-brand/10 pt-5 text-center text-sm text-stone-600">
          <p>
            Need staff access?{' '}
            <Link href="/staff/register" className="font-bold text-brand">
              Request an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}