import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LayoutDashboard, Package, Tags, ShoppingBag, Star, Mail, Settings, LogOut, PanelsTopLeft, Image as ImageIcon, Users, Database, ShieldCheck, KeyRound, ScrollText } from 'lucide-react';
import { AdminRealtimeRefresh } from '@/components/admin/admin-realtime-refresh';
import { auth } from '@/lib/auth';
import { getStaffAccess, isBootstrapAvailable } from '@/lib/rbac';

const nav = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.read' },
  { href: '/admin/products', label: 'Products', icon: Package, permission: 'products.read' },
  { href: '/admin/categories', label: 'Categories', icon: Tags, permission: 'categories.read' },
  { href: '/admin/banners', label: 'Homepage banners', icon: ImageIcon, permission: 'content.read' },
  { href: '/admin/ui-editor', label: 'UI editor', icon: PanelsTopLeft, permission: 'content.read' },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag, permission: 'orders.read' },
  { href: '/admin/reviews', label: 'Reviews', icon: Star, permission: 'reviews.read' },
  { href: '/admin/enquiries', label: 'Enquiries', icon: Mail, permission: 'enquiries.read' },
  { href: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings.read' },
  { href: '/admin/staff', label: 'Staff', icon: Users, permission: 'staff.read' },
  { href: '/admin/database', label: 'Database', icon: Database, permission: 'database.read' },
  { href: '/admin/roles', label: 'Roles & permissions', icon: KeyRound, permission: 'roles.read' },
  { href: '/admin/audit', label: 'Activity log', icon: ScrollText, permission: 'audit.read' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !userId) redirect('/login?next=/admin');
  const access = await getStaffAccess(userId);
  if (!access.active) redirect('/login?next=/admin');
  const showBootstrap = access.permissionKeys.includes('staff.update') && await isBootstrapAvailable();
  const isSuperAdmin = access.roleKeys.includes('super_admin');
  const visibleNav = nav.filter(({ href, permission }) => (
    (href === '/admin/staff' || href === '/admin/database' || href === '/admin/roles')
      ? isSuperAdmin
      : isSuperAdmin || access.permissionKeys.includes(permission)
  ));

  return (
    <div className="flex min-h-screen bg-stone-50">
      {(isSuperAdmin || access.permissionKeys.includes('dashboard.read')) && <AdminRealtimeRefresh />}
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white md:block">
        <div className="px-6 py-5 border-b border-stone-200">
          <Link href="/admin" className="text-lg font-semibold tracking-tight text-emerald-900">Afrinatura</Link>
          <p className="text-xs text-stone-500 mt-0.5">Admin</p>
        </div>
        <nav className="p-3 space-y-0.5">
          {visibleNav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-stone-700 hover:bg-stone-100">
              <Icon className="w-4 h-4" />{label}
            </Link>
          ))}
          {showBootstrap && (
            <Link href="/admin/super-admin-setup" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-stone-700 hover:bg-stone-100">
              <ShieldCheck className="w-4 h-4" />Set up Super Admin
            </Link>
          )}
        </nav>
        <div className="p-3 mt-auto border-t border-stone-200">
          <p className="px-3 text-xs text-stone-500 mb-2">{session.user.email}</p>
          <form action="/api/auth/signout" method="post">
            <button className="flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm text-stone-700 hover:bg-stone-100">
              <LogOut className="w-4 h-4" />Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="h-14 border-b border-stone-200 bg-white flex items-center px-6">
          <p className="text-sm text-stone-500">Admin · Afrinatura</p>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}