'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';

export function SignOutButton() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    setError('');
    try {
      await signOut({ callbackUrl: '/login' });
    } catch {
      setBusy(false);
      setError('Unable to sign out. Please try again.');
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void handleSignOut()} disabled={busy}
        className="flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm text-stone-700 hover:bg-stone-100 disabled:opacity-60">
        <LogOut className="w-4 h-4" />{busy ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert" className="px-3 pt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
