'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { GoogleSignInButton } from '@/components/google-sign-in-button';

function safeNextPath(next?: string) {
  return next?.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

export default function RegisterPage({ searchParams }: { searchParams: { next?: string } }) {
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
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
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = typeof result === 'object' && result !== null && 'error' in result
          && typeof result.error === 'string' ? result.error : 'Registration failed';
        throw new Error(message);
      }
      setOk(true);
    } catch (registrationError) {
      setError(registrationError instanceof Error ? registrationError.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-3xl border border-brand/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="font-serif text-4xl text-brand">Create account</h1>
        {ok ? (
          <div className="mt-6">
            <p className="text-brand">Your account is ready.</p>
            <Link href={`/login?next=${encodeURIComponent(callbackUrl)}`}
              className="mt-4 block rounded-lg bg-brand py-3 text-center font-semibold text-white">Sign in</Link>
          </div>
        ) : (
          <>
            <GoogleSignInButton callbackUrl={callbackUrl} />
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label>Name
                <input name="name" required minLength={2} autoComplete="name"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>Email
                <input name="email" type="email" required autoComplete="email"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              <label>Password
                <input name="password" type="password" required minLength={8} autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
              </label>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <button disabled={loading} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60">
                {loading ? 'Creating…' : 'Create account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
