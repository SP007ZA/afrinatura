import { redirect } from 'next/navigation';
import { SuperAdminSetupForm } from '@/components/admin/super-admin-setup-form';
import { isBootstrapAvailable, requirePagePermission } from '@/lib/rbac';

export default async function SuperAdminSetupPage() {
  await requirePagePermission('staff.update');
  if (!(await isBootstrapAvailable())) redirect('/admin?setup=complete');

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">One-time setup</p>
        <h1 className="mt-1 text-2xl font-semibold">Create the Super Admin account</h1>
        <p className="mt-2 text-sm text-stone-600">
          This protected setup creates the account for maphanga1sp@gmail.com. Choose a strong password and sign in with it after setup.
        </p>
      </div>
      <SuperAdminSetupForm />
    </div>
  );
}
