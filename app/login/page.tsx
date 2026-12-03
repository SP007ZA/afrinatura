'use client';
import { FormEvent, useState } from 'react';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { GoogleSignInButton } from '@/components/google-sign-in-button';

function safeNextPath(next?: string) {
  return next?.startsWith('/') && !next.startsWith('//') ? next : '/auth/redirect';
}

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const callbackUrl = safeNextPath(searchParams.next);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    try {
      const result = await signIn('credentials', {
        email: formData.get('email'),
        password: formData.get('password'),
        redirect: false,
        callbackUrl,
      });
      if (result?.error) setError('Email or password is incorrect');
      else if (result?.url) window.location.href = result.url;
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-3xl border border-brand/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Welcome back</p>
        <h1 className="mt-2 font-serif text-4xl text-brand">Sign in</h1>
        <GoogleSignInButton callbackUrl={callbackUrl} />
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label>Email
            <input name="email" type="email" required autoComplete="email"
              className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
          </label>
          <label>Password
            <input name="password" type="password" required autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button disabled={loading} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-stone-600">
          New customer? <Link href={`/register?next=${encodeURIComponent(callbackUrl)}`} className="font-bold text-brand">Create an account</Link>
        </p>
        <p className="mt-3 text-center text-sm text-stone-600">
          Just checking out? <Link href="/checkout" className="font-bold text-brand">Continue as a guest</Link>
        </p>
        <p className="mt-3 text-center text-sm text-stone-600">
          Staff member? <Link href="/staff/register" className="font-bold text-brand">Request staff access</Link>
        </p>
      </div>
    </div>
  );
}
