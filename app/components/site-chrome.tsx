'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

type SiteChromeProps = {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
  floatingAction: ReactNode;
};

export function SiteChrome({ children, header, footer, floatingAction }: SiteChromeProps) {
  const pathname = usePathname();
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');

  return (
    <>
      {!isAdminPage && header}
      <main className="flex-1">{children}</main>
      {!isAdminPage && footer}
      {!isAdminPage && floatingAction}
    </>
  );
}
