'use client';

import { useEffect, useState } from 'react';

/** The time that is left, by the server's clock. */
export function Countdown({ endsAt, clockAhead }: { endsAt: number; clockAhead: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.ceil((endsAt - now - clockAhead) / 1_000));
  return (
    <span className="font-semibold tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}
