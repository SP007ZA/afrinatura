'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

type Permission = { id: string; key: string; module: string; action: string; description: string };
type Role = {
  id: string;
  key: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissionIds: string[];
};

export function RoleManager() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const permissionGroups = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      groups.set(permission.module, [...(groups.get(permission.module) ?? []), permission]);
    }
    return [...groups.entries()];
  }, [permissions]);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/admin/roles', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to load role permissions.');
      setRoles(result.roles);
      setPermissions(result.permissions);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load role permissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError('');
    try {
      const response = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: formData.get('key'),
          name: formData.get('name'),
          description: formData.get('description'),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to create role.');
      form.reset();
      await refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Unable to create role.');
    }
  }

  async function deleteRole(role: Role) {
    if (!window.confirm(`Delete the ${role.name} role? It must not be assigned to any staff.`)) return;
    setError('');
    try {
      const response = await fetch(`/api/admin/roles?id=${encodeURIComponent(role.id)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to delete role.');
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete role.');
    }
  }

  if (loading) return <p className="text-sm text-stone-600">Loading roles…</p>;

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={createRole} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-5 md:grid-cols-3">
        <label className="text-sm font-medium">Role key
          <input name="key" required pattern="[a-z][a-z0-9_]{2,49}" placeholder="regional_manager" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium">Display name
          <input name="name" required minLength={2} maxLength={80} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium">Description
          <input name="description" maxLength={240} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
        </label>
        <button className="w-fit rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white md:col-span-3">Create custom role</button>
      </form>

      <div className="space-y-3">
        {roles.map((role) => (
          <RoleEditor key={role.id} role={role} groups={permissionGroups} onSaved={refresh} onDelete={deleteRole} />
        ))}
      </div>
    </div>
  );
}

function RoleEditor({
  role,
  groups,
  onSaved,
  onDelete,
}: {
  role: Role;
  groups: Array<[string, Permission[]]>;
  onSaved: () => Promise<void>;
  onDelete: (role: Role) => Promise<void>;
}) {
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [selected, setSelected] = useState(role.permissionIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function togglePermission(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/roles?id=${encodeURIComponent(role.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, permissionIds: selected }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to save role.');
      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save role.');
    } finally {
      setBusy(false);
    }
  }

  const locked = role.key === 'super_admin';
  return (
    <details className="rounded-xl border border-stone-200 bg-white">
      <summary className="cursor-pointer px-5 py-4">
        <span className="font-semibold">{role.name}</span>
        <span className="ml-2 text-xs text-stone-500">{role.key}{role.isSystem ? ' · built-in' : ''}</span>
        <span className="ml-3 text-xs text-stone-500">{role.permissionIds.length} permissions</span>
      </summary>
      <div className="space-y-5 border-t border-stone-100 p-5">
        {locked ? (
          <p className="text-sm text-stone-600">Super Admin always has full access; this role is protected.</p>
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm font-medium">Display name
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
              </label>
              <label className="text-sm font-medium">Description
                <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
              </label>
            </div>
            {groups.map(([module, items]) => (
              <fieldset key={module} className="rounded-lg border border-stone-200 p-3">
                <legend className="px-1 text-sm font-semibold capitalize">{module}</legend>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((permission) => (
                    <label key={permission.id} className="flex items-start gap-2 text-sm">
                      <input type="checkbox" checked={selected.includes(permission.id)} onChange={() => togglePermission(permission.id)} className="mt-1" />
                      <span>{permission.action.replace(/_/g, ' ')}<span className="block text-xs text-stone-500">{permission.key}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void save()} disabled={busy} className="rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {busy ? 'Saving…' : 'Save role'}
              </button>
              {!role.isSystem && (
                <button onClick={() => void onDelete(role)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">
                  Delete role
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </details>
  );
}
