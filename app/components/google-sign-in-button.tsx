'use client';

import { useEffect, useState } from 'react';
import { getProviders, signIn } from 'next-auth/react';

export function GoogleSignInButton({ callbackUrl }: { callbackUrl: string }) {
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getProviders()
      .then((providers) => {
        if (active) setAvailable(Boolean(providers?.google));
      })
      .catch(() => {
        if (active) setError('Google sign-in is currently unavailable. Please try again later.');
      });
    return () => { active = false; };
  }, []);

  async function continueWithGoogle() {
    setError('');
    try {
      await signIn('google', { callbackUrl });
    } catch {
      setError('Google sign-in could not be started. Please try again.');
    }
  }

  if (!available && !error) return null;

  return (
    <div className="mt-4">
      {available && (
        <button type="button" onClick={() => void continueWithGoogle()}
          className="w-full rounded-lg border border-brand/20 bg-white py-3 font-semibold text-brand hover:bg-brand-soft">
          Continue with Google
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
