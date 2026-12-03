'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArchiveToggle } from '@/components/admin/archive-toggle';

export function EnquiryStatusSelect({ id, current, archived }: { id: string; current: string; archived: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setBusy(true);
    await fetch(`/api/admin/products/enquiries/enquiries/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: e.target.value }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <select defaultValue={current} onChange={onChange} disabled={busy}
        className="rounded-md border border-stone-300 px-2 py-1 text-xs bg-white">
        <option value="new">new</option>
        <option value="replied">replied</option>
        <option value="closed">closed</option>
      </select>
      <ArchiveToggle endpoint={`/api/admin/products/enquiries/enquiries/${id}`} archived={archived} />
    </div>
  );
}