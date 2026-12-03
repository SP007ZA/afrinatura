'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type TableOption = { key: string; label: string };
type TableInfo = {
  key: string;
  label: string;
  primaryKey: string;
  columns: Array<{ property: string; name: string; type: string; notNull: boolean; hasDefault: boolean }>;
};
type JsonRecord = Record<string, unknown>;
const PAGE_SIZE = 25;

async function responseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}

export function DatabaseManager() {
  const [tables, setTables] = useState<TableOption[]>([]);
  const [selected, setSelected] = useState('');
  const [info, setInfo] = useState<TableInfo | null>(null);
  const [rows, setRows] = useState<JsonRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [newRecord, setNewRecord] = useState('{\n  \n}');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rowsRef = useRef(0);
  const selectedRef = useRef('');
  const requestRef = useRef<AbortController | null>(null);

  const loadRows = useCallback(async (table: string, append = false) => {
    if (!table) return;
    setError('');
    setLoading(true);
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const offset = append ? rowsRef.current : 0;
      const response = await fetch(`/api/admin/database?table=${encodeURIComponent(table)}&limit=${PAGE_SIZE}&offset=${offset}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(result.error ?? 'Unable to load records.');
      if (controller.signal.aborted || selectedRef.current !== table) return;
      setInfo(result.table);
      setRows((current) => {
        const next = append ? [...current, ...result.rows] : result.rows;
        rowsRef.current = next.length;
        return next;
      });
      setHasMore(result.rows.length === PAGE_SIZE);
    } catch (loadError) {
      if (controller.signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : 'Unable to load records.');
    } finally {
      if (requestRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/database', { cache: 'no-store' })
      .then(async (response) => {
        const result = await responseJson(response);
        if (!response.ok) throw new Error(result.error ?? 'Unable to load database tables.');
        if (!active) return;
        setTables(result.tables);
        const defaultTable = result.tables.find((table: TableOption) => table.key === 'products') ?? result.tables[0];
        if (defaultTable) {
          selectedRef.current = defaultTable.key;
          setSelected(defaultTable.key);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load database tables.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setRows([]);
    rowsRef.current = 0;
    setInfo(null);
    if (selected) void loadRows(selected);
    return () => requestRef.current?.abort();
  }, [selected, loadRows]);

  async function createRecord() {
    if (!selected) return;
    let data: unknown;
    try {
      data = JSON.parse(newRecord);
    } catch {
      setError('New record must be valid JSON.');
      return;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      setError('New record must be a JSON object.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: selected, data }),
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(result.error ?? 'Unable to create record.');
      setNewRecord('{\n  \n}');
      await loadRows(selected);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Unable to create record.');
    } finally {
      setBusy(false);
    }
  }

  async function saveRecord(row: JsonRecord) {
    if (!selected || !info) return;
    const id = row[info.primaryKey];
    if (id === undefined || id === null) {
      setError(`Record is missing primary key "${info.primaryKey}".`);
      return;
    }
    const data = { ...row };
    delete data[info.primaryKey];
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/database?table=${encodeURIComponent(selected)}&id=${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(result.error ?? 'Unable to update record.');
      await loadRows(selected);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update record.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteRecord(row: JsonRecord) {
    if (!selected || !info) return;
    const id = row[info.primaryKey];
    if (id === undefined || id === null) {
      setError(`Record is missing primary key "${info.primaryKey}".`);
      return;
    }
    if (!window.confirm(`Permanently delete this ${info.label} record? Related records may also be deleted.`)) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/database?table=${encodeURIComponent(selected)}&id=${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(result.error ?? 'Unable to delete record.');
      await loadRows(selected);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete record.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Super Admin only. Authentication, user credentials, staff roles, and audit tables are excluded. Deleting a record may cascade to related records.
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Database table
          <select value={selected} onChange={(event) => {
            selectedRef.current = event.target.value;
            setSelected(event.target.value);
          }} className="mt-1 block min-w-64 rounded-lg border border-stone-300 bg-white px-3 py-2">
            {tables.map((table) => <option key={table.key} value={table.key}>{table.label}</option>)}
          </select>
        </label>
        {info && <p className="text-sm text-stone-500">{rows.length} records loaded · primary key: {info.primaryKey}</p>}
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {info && (
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold">Create {info.label.toLowerCase()} record</h2>
          <p className="mt-1 text-xs text-stone-500">Enter a JSON object. Database constraints and relationships are enforced.</p>
          <textarea value={newRecord} onChange={(event) => setNewRecord(event.target.value)} spellCheck={false}
            className="mt-3 min-h-32 w-full rounded-lg border border-stone-300 p-3 font-mono text-xs" />
          <button onClick={() => void createRecord()} disabled={busy} className="mt-3 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Saving…' : 'Create record'}
          </button>
        </section>
      )}

      <div className="space-y-3">
        {loading && <p className="text-sm text-stone-600">Loading records from the database…</p>}
        {!loading && info && !rows.length && <p className="rounded-lg border border-stone-200 bg-white p-5 text-sm text-stone-600">No records in this table.</p>}
        {rows.map((row, index) => (
          <RecordEditor key={`${selected}-${String(row[info?.primaryKey ?? 'id'])}-${index}`}
            row={row} table={info?.label ?? ''} primaryKey={info?.primaryKey ?? 'id'}
            busy={busy} onSave={saveRecord} onDelete={deleteRecord} />
        ))}
        {hasMore && (
          <button onClick={() => void loadRows(selected, true)} disabled={loading} className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold">
            Load next page (25)
          </button>
        )}
      </div>
    </div>
  );
}

function RecordEditor({
  row,
  table,
  primaryKey,
  busy,
  onSave,
  onDelete,
}: {
  row: JsonRecord;
  table: string;
  primaryKey: string;
  busy: boolean;
  onSave: (row: JsonRecord) => Promise<void>;
  onDelete: (row: JsonRecord) => Promise<void>;
}) {
  const [opened, setOpened] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const id = row[primaryKey];

  useEffect(() => {
    if (opened) setValue(JSON.stringify(row, null, 2));
  }, [opened, row]);

  async function save() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      setError('Record must be valid JSON.');
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setError('Record must be a JSON object.');
      return;
    }
    setError('');
    await onSave(parsed as JsonRecord);
  }

  return (
    <details onToggle={(event) => {
      if (event.currentTarget.open) setOpened(true);
    }} className="rounded-xl border border-stone-200 bg-white">
      <summary className="cursor-pointer px-5 py-3 text-sm font-medium">{table} · {primaryKey}: {String(id)}</summary>
      {opened && <div className="border-t border-stone-100 p-4">
        <textarea value={value} onChange={(event) => setValue(event.target.value)} spellCheck={false}
          className="min-h-48 w-full rounded-lg border border-stone-300 p-3 font-mono text-xs" />
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        <div className="mt-3 flex gap-2">
          <button onClick={() => void save()} disabled={busy} className="rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Save changes</button>
          <button onClick={() => void onDelete(row)} disabled={busy} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">Delete record</button>
        </div>
      </div>}
    </details>
  );
}
