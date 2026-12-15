'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { SiteUiSection, SiteUiItem } from '@/lib/site-ui-types';

const editablePages = [
  { slug: 'about', title: 'About / Our story' },
  { slug: 'faq', title: 'FAQ' },
  { slug: 'contact', title: 'Contact' },
  { slug: 'shipping-returns', title: 'Shipping & returns' },
  { slug: 'privacy', title: 'Privacy policy' },
  { slug: 'terms', title: 'Terms & conditions' },
  { slug: 'cookies', title: 'Cookie policy' },
] as const;

function copySections(sections: SiteUiSection[]) {
  return sections.map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item })),
  }));
}

export function UiContentEditor({ initial }: { initial: SiteUiSection[] }) {
  const router = useRouter();
  const [sections, setSections] = useState(() => copySections(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function updateSection(key: SiteUiSection['key'], values: Partial<SiteUiSection>) {
    setSections((current) => current.map((section) => section.key === key ? { ...section, ...values } : section));
    setSaved(false);
  }

  function updateItem(sectionKey: SiteUiSection['key'], itemId: string, values: Partial<SiteUiItem>) {
    setSections((current) => current.map((section) => section.key === sectionKey
      ? { ...section, items: section.items.map((item) => item.id === itemId ? { ...item, ...values } : item) }
      : section));
    setSaved(false);
  }

  function addItem(section: SiteUiSection) {
    const item: SiteUiItem = {
      id: crypto.randomUUID(),
      label: '',
      href: '/',
      pageSlug: null,
      pageTitle: null,
      pageContent: null,
      sortOrder: section.items.length,
      visible: true,
    };
    updateSection(section.key, { items: [...section.items, item] });
  }

  function removeItem(section: SiteUiSection, itemId: string) {
    updateSection(section.key, {
      items: section.items
        .filter((item) => item.id !== itemId)
        .map((item, index) => ({ ...item, sortOrder: index })),
    });
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch('/api/admin/ui-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? 'Unable to save UI content');
      setSections(copySections(result.sections));
      setSaved(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save UI content');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-sm leading-6 text-stone-600">
          Edit footer section headings, links, and the copy shown on supported pages. Hidden links remain editable here.
        </p>
        <button type="submit" disabled={saving}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-emerald-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saved ? 'Saved' : 'Save UI content'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">Changes saved and published.</p>}

      {sections.map((section) => (
        <section key={section.key} className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px] sm:items-end">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-stone-600">Section heading</span>
              <input required value={section.title}
                onChange={(event) => updateSection(section.key, { title: event.target.value })}
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-stone-600">Display order</span>
              <input type="number" step="1" value={section.sortOrder}
                onChange={(event) => updateSection(section.key, { sortOrder: Number(event.target.value) })}
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
            </label>
          </div>

          <div className="space-y-4">
            {section.items.map((item) => (
              <article key={item.id} className="space-y-4 rounded-md border border-stone-200 bg-stone-50/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-stone-800">Subcategory / link</h3>
                  <button type="button" onClick={() => removeItem(section, item.id)}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-stone-600">Link label</span>
                    <input required value={item.label}
                      onChange={(event) => updateItem(section.key, item.id, { label: event.target.value })}
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-stone-600">Link URL</span>
                    <input required value={item.href}
                      onChange={(event) => updateItem(section.key, item.id, { href: event.target.value })}
                      placeholder="/about or https://example.com"
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-stone-600">Editable page content (optional)</span>
                    <select value={item.pageSlug ?? ''}
                      onChange={(event) => {
                        const pageSlug = event.target.value as SiteUiItem['pageSlug'] | '';
                        const page = editablePages.find((candidate) => candidate.slug === pageSlug);
                        updateItem(section.key, item.id, {
                          pageSlug: pageSlug || null,
                          pageTitle: pageSlug ? item.pageTitle || page?.title || item.label : null,
                          pageContent: pageSlug ? item.pageContent ?? '' : null,
                          href: pageSlug ? `/${pageSlug}` : item.href,
                        });
                      }}
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm">
                      <option value="">Link only (no page editor)</option>
                      {editablePages.map((page) => <option key={page.slug} value={page.slug}>{page.title}</option>)}
                    </select>
                  </label>
                  {item.pageSlug && (
                    <>
                      <label className="block sm:col-span-2">
                        <span className="mb-1 block text-xs font-medium text-stone-600">Page heading</span>
                        <input value={item.pageTitle ?? ''}
                          onChange={(event) => updateItem(section.key, item.id, { pageTitle: event.target.value })}
                          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm" />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-1 block text-xs font-medium text-stone-600">
                          {item.pageSlug === 'about' ? 'Page content (Markdown)' : 'Page content'}
                        </span>
                        {item.pageSlug === 'about' && (
                          <span className="mb-2 block text-xs text-stone-500">
                            Use ## for section headings, ### for smaller headings, - for list items, and **text** for bold.
                          </span>
                        )}
                        {item.pageSlug === 'faq' && <span className="mb-2 block text-xs text-stone-500">Put each question on the first line and its answer below. Separate entries with a blank line.</span>}
                        <textarea rows={item.pageSlug === 'about' ? 18 : 5} value={item.pageContent ?? ''}
                          onChange={(event) => updateItem(section.key, item.id, { pageContent: event.target.value })}
                          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm leading-6" />
                      </label>
                    </>
                  )}
                  <label className="flex items-center gap-2 text-sm text-stone-700">
                    <input type="checkbox" checked={item.visible}
                      onChange={(event) => updateItem(section.key, item.id, { visible: event.target.checked })} />
                    Show this link in the footer
                  </label>
                  <label className="block sm:max-w-[140px]">
                    <span className="mb-1 block text-xs font-medium text-stone-600">Display order</span>
                    <input type="number" step="1" value={item.sortOrder}
                      onChange={(event) => updateItem(section.key, item.id, { sortOrder: Number(event.target.value) })}
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm" />
                  </label>
                </div>
              </article>
            ))}
          </div>

          <button type="button" onClick={() => addItem(section)}
            className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
            <Plus className="h-4 w-4" /> Add subcategory
          </button>
        </section>
      ))}
    </form>
  );
}
