'use client';

import { useEffect } from 'react';

export function AuthSessionSync() {
  useEffect(() => {
    const channel = typeof BroadcastChannel === 'undefined'
      ? null
      : new BroadcastChannel('next-auth');

    function handleMessage(event: MessageEvent<unknown>) {
      if (typeof event.data !== 'object' || event.data === null) return;
      const message = event.data as { event?: unknown; data?: { trigger?: unknown } };
      if (message.event === 'session' && message.data?.trigger === 'signout') {
        window.location.reload();
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }

    channel?.addEventListener('message', handleMessage);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      channel?.removeEventListener('message', handleMessage);
      channel?.close();
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  return null;
}
