'use client';

import { useState } from 'react';
import { Loader2, MailCheck } from 'lucide-react';

export function ResendVerificationButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function resend() {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/auth/verify-email/resend', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        if (data?.alreadyVerified) {
          setMessage('Your email is already verified.');
        } else {
          setMessage('Verification email sent. Check your inbox.');
        }
      } else {
        setError(
          typeof data?.error === 'string'
            ? data.error
            : 'Unable to send verification email.',
        );
      }
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={resend}
        disabled={loading}
        className="inline-flex items-center gap-2 self-start rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
        {loading ? 'Sending…' : 'Resend verification email'}
      </button>
      {message && (
        <p role="status" className="text-sm font-semibold text-brand">{message}</p>
      )}
      {error && (
        <p role="status" className="text-sm font-semibold text-red-700">{error}</p>
      )}
    </div>
  );
}