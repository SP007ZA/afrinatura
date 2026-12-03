import { requirePermission } from '@/lib/rbac';

export async function requireAdmin() {
  return requirePermission('dashboard.read');
}
