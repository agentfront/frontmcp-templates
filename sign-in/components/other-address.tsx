'use client';

import { useSyncExternalStore } from 'react';

/** This site signs people in at one address only. Somebody who opened it at another one learns where to go. */
export function OtherAddress({ origin }: { origin: string }) {
  const isElsewhere = useSyncExternalStore(
    () => () => {},
    () => window.location.origin !== origin,
    () => false,
  );
  if (!isElsewhere) return null;
  return (
    <p role="alert" className="border-b border-ask bg-ask-soft px-4 py-3 text-center text-pretty">
      Signing in works only at{' '}
      <a className="link font-semibold" href={origin}>
        {origin}
      </a>
      . Is this address the right one? Then set it as <code className="font-mono text-sm">SITE_URL</code>.
    </p>
  );
}
