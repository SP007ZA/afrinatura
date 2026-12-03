import { RoleManager } from '@/components/admin/role-manager';
import { requireSuperAdminPage } from '@/lib/rbac';

export default async function RolesPage() {
  await requireSuperAdminPage();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Roles and permissions</h1>
        <p className="mt-1 text-sm text-stone-600">Edit role templates and grant only the permissions each staff role needs.</p>
      </div>
      <RoleManager />
    </div>
  );
}
