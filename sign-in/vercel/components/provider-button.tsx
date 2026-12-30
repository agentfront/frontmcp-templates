'use client';

import { useState } from 'react';

/** Leads to your provider, where the visitor signs in. */
export function ProviderButton({ onPress, isOff }: { onPress: () => Promise<void>; isOff?: boolean }) {
  const [isLeaving, setIsLeaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function press() {
    setIsLeaving(true);
    setProblem(undefined);
    await onPress().catch((error: Error) => {
      setProblem(error.message);
      setIsLeaving(false);
    });
  }

  return (
    <div>
      <button type="button" className="button-primary" disabled={isLeaving || isOff} onClick={() => void press()}>
        {isLeaving ? 'One moment…' : 'Sign in'}
      </button>
      {problem && (
        <p role="alert" className="mt-2 max-w-sm text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
