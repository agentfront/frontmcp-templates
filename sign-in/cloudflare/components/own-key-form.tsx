'use client';

import type { ChatTransport, UIMessage } from 'ai';
import { useRef, useState, type FormEvent } from 'react';

import type { Holder } from '@/lib/house-view';
import { PROVIDERS, type ProviderId } from '@/lib/providers';

export interface OwnKey {
  providerName: string;
  /** Opens the chat of one person on this key. */
  connect: (holder: Holder) => Promise<ChatTransport<UIMessage>>;
}

/** Asks for a visitor's own key. The key field has no `name`, so no form can ever send it to this site. */
export function OwnKeyForm({ onReady, onBack }: { onReady: (key: OwnKey) => void; onBack?: () => void }) {
  const [providerId, setProviderId] = useState<ProviderId>('openai');
  const [isConnecting, setIsConnecting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const keyInput = useRef<HTMLInputElement>(null);
  const provider = PROVIDERS.find((candidate) => candidate.id === providerId)!;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const apiKey = keyInput.current?.value.trim();
    if (!apiKey) return;
    setIsConnecting(true);
    setProblem(undefined);
    try {
      const { createOwnKeyTransport } = await import('@/lib/own-key');
      onReady({ providerName: provider.name, connect: (holder) => createOwnKeyTransport(providerId, apiKey, holder) });
    } catch {
      setProblem('This part of the page could not be loaded. Try again.');
      setIsConnecting(false);
    }
  }

  return (
    <form className="mt-4 grid gap-4" onSubmit={submit}>
      <p>
        Chat on your own key.{' '}
        <span className="text-muted">
          It stays in this tab and goes straight to {provider.name}. This site never receives it.
        </span>
      </p>
      <div>
        <label className="mb-1.5 block text-[15px] font-semibold" htmlFor="provider">
          Provider
        </label>
        <select
          id="provider"
          className="control"
          value={providerId}
          onChange={(event) => setProviderId(event.target.value as ProviderId)}
        >
          {PROVIDERS.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <div className="mb-1.5 flex justify-between gap-4 text-[15px]">
          <label className="font-semibold" htmlFor="key">
            {provider.name} API key
          </label>
          <a className="link -my-1 py-1" href={provider.keyPage} target="_blank" rel="noreferrer">
            Get a key
          </a>
        </div>
        <input id="key" ref={keyInput} className="control font-mono" type="password" autoComplete="off" spellCheck={false} required />
      </div>
      {problem && (
        <p role="alert" className="text-danger">
          {problem}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="button-primary flex-1" disabled={isConnecting}>
          {isConnecting ? 'Connecting…' : 'Use this key'}
        </button>
        {onBack && (
          <button type="button" className="button-plain" onClick={onBack}>
            Back
          </button>
        )}
      </div>
    </form>
  );
}
