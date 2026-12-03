'use client';

import { useCallback, useEffect, useState } from 'react';

type RoleOption = { id: string; key: string; name: string };
type StaffEntry = {
  userId: string;
  email: string;
  name: string | null;
  status: string;
  createdAt: string;
  roles: RoleOption[];
};

export function StaffManager() {
  const [staff, setStaff] = useState<StaffEntry[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/admin/staff', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to load staff.');
      setStaff(result.staff);
      setRoles(result.roles);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  if (loading) return <p className="text-sm text-stone-600">Loading staff…</p>;
  if (error && !staff.length) return <p role="alert" className="text-sm text-red-700">{error}</p>;

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!staff.length && <p className="rounded-lg border border-stone-200 bg-white p-5 text-sm text-stone-600">No staff access requests yet.</p>}
      {staff.map((member) => (
        <StaffRow key={member.userId} member={member} roles={roles} onSaved={refresh} />
      ))}
    </div>
  );
}

function StaffRow({ member, roles, onSaved }: { member: StaffEntry; roles: RoleOption[]; onSaved: () => Promise<void> }) {
  const [status, setStatus] = useState(member.status);
  const [roleIds, setRoleIds] = useState(member.roles.map((role) => role.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function toggleRole(id: string) {
    setRoleIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/staff/${member.userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, roleIds }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to update staff access.');
      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update staff access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{member.name || 'Unnamed account'}</h2>
          <p className="text-sm text-stone-600">{member.email}</p>
          <p className="mt-1 text-xs text-stone-500">Requested / created {new Date(member.createdAt).toLocaleDateString()}</p>
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-sm">
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {roles.map((role) => (
          <label key={role.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={roleIds.includes(role.id)} onChange={() => toggleRole(role.id)} />
            {role.name}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <button onClick={() => void save()} disabled={busy} className="mt-4 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? 'Saving…' : 'Save staff access'}
      </button>
    </section>
  );
}
