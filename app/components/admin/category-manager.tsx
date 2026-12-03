'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Loader2, X, Check } from 'lucide-react';

type Cat = { id: string; name: string; slug: string; description: string | null; sortOrder: number };

export function CategoryManager({ initial }: { initial: Cat[] }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState({ name: '', slug: '', description: '', sortOrder: 0 });

  function startAdd() { setAdding(true); setDraft({ name: '', slug: '', description: '', sortOrder: categories.length }); }
  function startEdit(c: Cat) { setEditingId(c.id); setDraft({ name: c.name, slug: c.slug, description: c.description ?? '', sortOrder: c.sortOrder }); }
  function cancel() { setEditingId(null); setAdding(false); setError(null); }

  async function save() {
    setBusy(true); setError(null);
    try {
      const isEdit = Boolean(editingId);
      const body = {
        name: draft.name,
        slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        description: draft.description || null,
        sortOrder: Number(draft.sortOrder) || 0,
      };
      const res = await fetch(isEdit ? `/api/admin/categories/${editingId}` : '/api/admin/categories', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok) throw new Error(result?.error ?? 'Unable to save category');
      const saved = result?.category as Cat | undefined;
      if (!saved) throw new Error('The server did not return the saved category');
      setCategories((current) => {
        const next = isEdit
          ? current.map((category) => category.id === saved.id ? saved : category)
          : [...current, saved];
        return next.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      });
      cancel();
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save category'); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this category? Products in it will become uncategorised.')) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      const result = await res.json().catch(() => null);
      if (!res.ok) throw new Error(result?.error ?? 'Unable to delete category');
      setCategories((current) => current.filter((category) => category.id !== id));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to delete category');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {!adding && !editingId && (
        <button onClick={startAdd} disabled={busy}
          className="inline-flex items-center gap-2 rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
          <Plus className="w-4 h-4" /> Add category
        </button>
      )}

      {error && !adding && !editingId && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {(adding || editingId) && (
        <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="rounded-lg border border-stone-200 bg-white p-4 space-y-3">
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Name</label>
              <input required minLength={2} value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Slug</label>
              <input value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="auto from name"
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm font-mono" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
              <textarea value={draft.description} rows={2}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Sort order</label>
              <input type="number" step="1" value={draft.sortOrder}
                onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm" />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={cancel} disabled={busy}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-3 py-1.5 text-sm">
              <X className="w-3 h-3" /> Cancel
            </button>
            <button type="submit" disabled={busy || !draft.name.trim()}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-900 text-white px-3 py-1.5 text-sm disabled:opacity-50">
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} {editingId ? 'Update category' : 'Save category'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="text-left px-5 py-2">Order</th>
              <th className="text-left px-5 py-2">Name</th>
              <th className="text-left px-5 py-2">Slug</th>
              <th className="text-left px-5 py-2">Description</th>
              <th className="text-right px-5 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-t border-stone-100">
                <td className="px-5 py-3 tabular-nums text-stone-500">{c.sortOrder}</td>
                <td className="px-5 py-3 font-medium">{c.name}</td>
                <td className="px-5 py-3 font-mono text-xs text-stone-500">{c.slug}</td>
                <td className="px-5 py-3 text-stone-600 max-w-md truncate">{c.description ?? '—'}</td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => startEdit(c)} disabled={busy}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-50">
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button onClick={() => remove(c.id)} disabled={busy}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!categories.length && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-stone-500">No categories yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}