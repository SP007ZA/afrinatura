import { AuditLog } from '@/components/admin/audit-log';
import { requirePagePermission } from '@/lib/rbac';

export default async function AuditPage() {
  await requirePagePermission('audit.read');
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Staff activity</h1>
        <p className="mt-1 text-sm text-stone-600">Recent access, approval, role, and database-management changes.</p>
      </div>
      <AuditLog />
    </div>
  );
}
