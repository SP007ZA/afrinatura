'use client';

import { FormEvent, useState } from 'react';
import { GoogleSignInButton } from '@/components/google-sign-in-button';

export function StaffSignupForm({ signedIn, email }: { signedIn: boolean; email?: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/staff/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signedIn ? {} : {
          name: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      });
      const result: { error?: string; verificationSent?: boolean } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok) {
        setError(result.error ?? 'Unable to submit your request.');
        return;
      }
      setVerificationSent(Boolean(result.verificationSent));
      setSubmitted(true);
    } catch {
      setError('Unable to submit your request right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <h2 className="font-semibold text-emerald-900">Request submitted</h2>
        <p className="mt-2 text-sm text-emerald-800">
          A Super Admin must approve your staff access before you can open the admin dashboard.
        </p>
        {!signedIn ? (
          verificationSent ? (
            <div className="mt-4 rounded-lg border border-emerald-300 bg-white p-3 text-sm">
              <p className="font-semibold text-emerald-900">Check your inbox</p>
              <p className="mt-1 text-stone-700">
                We&apos;ve sent a verification link to your email. You must verify your
                email before you can sign in to the staff portal, even after your access
                is approved.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
              <p className="font-semibold text-amber-900">Verification email not sent</p>
              <p className="mt-1 text-amber-900/90">
                Your account was created but we couldn&apos;t send a verification email
                right now. Sign in and use the &ldquo;Resend verification email&rdquo;
                button on your account page.
              </p>
            </div>
          )
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-5">
      {signedIn ? (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-stone-600">
            Request access for <strong>{email}</strong>.
          </p>
          <button
            disabled={busy}
            className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Submitting…' : 'Request staff access'}
          </button>
        </form>
      ) : (
        <>
          <GoogleSignInButton callbackUrl="/staff/register?request=1" />
          <div className="text-center text-xs uppercase tracking-wide text-stone-400">
            or use email and password
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              Full name
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Email
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
              <span className="mt-1 block text-xs font-normal text-stone-500">
                At least 12 characters. Your request remains pending until approved.
              </span>
            </label>
            <button
              disabled={busy}
              className="w-full rounded-lg bg-emerald-900 py-2 font-semibold text-white disabled:opacity-60"
            >
              {busy ? 'Submitting…' : 'Create account and request access'}
            </button>
          </form>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}