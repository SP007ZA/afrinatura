import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import { SettingsForm } from '@/components/admin/settings-form';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requirePagePermission('settings.read');
  const rows = await db.select().from(siteSettings);
  const map: Record<string, unknown> = {};
  for (const r of rows) map[r.key] = r.value;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <SettingsForm initial={map} />
    </div>
  );
}