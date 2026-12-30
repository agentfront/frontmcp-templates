'use client';

import { useState } from 'react';

const LABELS = { idle: 'Copy', copied: 'Copied', failed: 'Select the text to copy it' };

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<keyof typeof LABELS>('idle');

  async function copy() {
    const isCopied = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    setState(isCopied ? 'copied' : 'failed');
    setTimeout(() => setState('idle'), 2_000);
  }

  return (
    <button type="button" className="button-plain shrink-0" onClick={copy}>
      <span className="sr-only">{label}: </span>
      <span aria-live="polite">{LABELS[state]}</span>
    </button>
  );
}
