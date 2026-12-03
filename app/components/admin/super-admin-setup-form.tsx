'use client';

import { FormEvent, useState } from 'react';

export function SuperAdminSetupForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/admin/super-admin-bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          password: formData.get('password'),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'Unable to create the account.');
        return;
      }
      setComplete(true);
    } catch {
      setError('Unable to complete setup right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (complete) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <h2 className="font-semibold text-emerald-900">Super Admin account created</h2>
        <p className="mt-2 text-sm text-emerald-800">
          Sign out, then sign in using maphanga1sp@gmail.com and the password you just set.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <label className="block text-sm font-medium">
        Account email
        <input value="maphanga1sp@gmail.com" readOnly className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-stone-600" />
      </label>
      <label className="block text-sm font-medium">
        Full name
        <input name="name" required maxLength={120} autoComplete="name" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
      </label>
      <label className="block text-sm font-medium">
        New password
        <input name="password" type="password" required minLength={12} autoComplete="new-password" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
        <span className="mt-1 block text-xs font-normal text-stone-500">Use at least 12 characters. This password is never sent in chat.</span>
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
        {busy ? 'Creating account…' : 'Create Super Admin'}
      </button>
    </form>
  );
}
