import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getStaffAccess } from '@/lib/rbac';

export default async function PostLoginRedirectPage() {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) redirect('/login');

  const access = await getStaffAccess(userId);
  redirect(access.active ? '/admin' : '/account');
}
