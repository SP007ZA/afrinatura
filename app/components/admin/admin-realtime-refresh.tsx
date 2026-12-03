'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { PubSubClient } from '@ably/pubsub-device';

export function AdminRealtimeRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  useEffect(() => {
    router.refresh();
  }, [pathname, query, router]);

  useEffect(() => {
    let active = true;
    let realtime: PubSubClient | undefined;
    let unsubscribe: (() => void) | undefined;
    const refresh = () => router.refresh();
    const fallback = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);

    void import('@ably/pubsub-device').then(({ createClient }) => {
      if (!active) return;
      realtime = createClient({
        authUrl: '/api/ably/auth',
        authMethod: 'POST',
      });
      const channel = realtime.channels.get('admin-updates');
      unsubscribe = () => channel.unsubscribe('admin-updated', refresh);
      void channel.subscribe('admin-updated', refresh).catch((error) => {
        console.error('Unable to subscribe to admin realtime updates', error);
      });
    }).catch((error) => {
      console.error('Unable to initialize admin realtime updates', error);
    });

    return () => {
      active = false;
      window.clearInterval(fallback);
      window.removeEventListener('focus', refresh);
      unsubscribe?.();
      realtime?.close();
    };
  }, [router]);

  return null;
}
