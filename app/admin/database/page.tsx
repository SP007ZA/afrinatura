import { DatabaseManager } from '@/components/admin/database-manager';
import { requireSuperAdminPage } from '@/lib/rbac';

export default async function DatabasePage() {
  await requireSuperAdminPage();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Database manager</h1>
        <p className="mt-1 text-sm text-stone-600">Browse and manage business records using the live database.</p>
      </div>
      <DatabaseManager />
    </div>
  );
}
