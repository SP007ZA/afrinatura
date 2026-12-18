'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { Loader2, LogOut } from 'lucide-react';

export function SignOutButton({ className = '' }: { className?: string }) {
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        setLoading(true);
        // redirectTo is the NextAuth v5 option (your auth.ts uses the v5 API).
        void signOut({ redirectTo: '/' });
      }}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:text-brand disabled:opacity-60 ${className}`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      Sign out
    </button>
  );
}