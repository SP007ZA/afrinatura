import Link from 'next/link';
import { desc, eq, and, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { Mail, Phone } from 'lucide-react';
import { db } from '@/lib/db';
import { enquiries } from '@/lib/db/schema';
import { Card } from '@/components/ui/card';
import { EnquiryStatusSelect } from '@/components/admin/enquiry-status-form';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const FILTERS = ['new','replied','closed','all'] as const;

export default async function AdminEnquiriesPage({ searchParams }: { searchParams: { status?: string; archived?: string } }) {
  await requirePagePermission('enquiries.read');
  const current = searchParams.status ?? 'new';
  const archived = searchParams.archived === 'true';
  const conds: SQL[] = [];
  if (current !== 'all') conds.push(eq(enquiries.status, current as any));
  conds.push(archived ? isNotNull(enquiries.archivedAt) : isNull(enquiries.archivedAt));

  const rows = await db.select().from(enquiries)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(enquiries.createdAt))
    .limit(200);
  const hrefFor = (status: string, showArchived = archived) => {
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    if (showArchived) params.set('archived', 'true');
    const query = params.toString();
    return query ? `/admin/enquiries?${query}` : '/admin/enquiries';
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Enquiries</h1>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={hrefFor(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium border ${
              current === f ? 'bg-emerald-900 text-white border-emerald-900'
              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}>{f}</Link>
        ))}
      </div>
      <nav aria-label="Enquiry archive" className="flex gap-2">
        {[false, true].map((showArchived) => (
            <Link key={String(showArchived)} href={hrefFor(showArchived && !archived ? 'all' : current, showArchived)}
              aria-current={archived === showArchived ? 'page' : undefined}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                archived === showArchived
                  ? 'border-stone-700 bg-stone-700 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}>
              {showArchived ? 'Archived' : 'Active'}
            </Link>
        ))}
      </nav>

      <div className="space-y-3">
        {rows.map((e) => (
          <Card key={e.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <p className="font-medium">{e.name}</p>
                  <a href={`mailto:${e.email}`} className="text-xs text-emerald-800 hover:underline inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" />{e.email}
                  </a>
                  {e.phone && (
                    <a href={`tel:${e.phone}`} className="text-xs text-emerald-800 hover:underline inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />{e.phone}
                    </a>
                  )}
                </div>
                {e.subject && <p className="text-sm font-medium text-stone-700 mb-1">{e.subject}</p>}
                <p className="text-sm text-stone-700 whitespace-pre-line">{e.message}</p>
                <p className="mt-2 text-xs text-stone-500">
                  {new Date(e.createdAt).toLocaleString('en-ZA')}
                </p>
              </div>
              <EnquiryStatusSelect id={e.id} current={e.status} archived={Boolean(e.archivedAt)} />
            </div>
          </Card>
        ))}
        {!rows.length && (
          <Card className="p-12 text-center text-stone-500">No {current !== 'all' ? current : ''} enquiries.</Card>
        )}
      </div>
    </div>
  );
}