import { StaffManager } from '@/components/admin/staff-manager';
import { requireSuperAdminPage } from '@/lib/rbac';

export default async function StaffPage() {
  await requireSuperAdminPage();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Staff access</h1>
        <p className="mt-1 text-sm text-stone-600">Review requests, assign role templates, and suspend or restore access.</p>
      </div>
      <StaffManager />
    </div>
  );
}
