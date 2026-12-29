'use client';

import { useState, type FormEvent } from 'react';

import type { ToolSummary } from '@/lib/server-tools';

/** The search a model uses to find a tool, and every tool there is to find. */
export function ToolSearch({ tools, isBusy, onSearch }: { tools: ToolSummary[]; isBusy: boolean; onSearch: (query: string) => void }) {
  const [query, setQuery] = useState('fuel in the tractor');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length > 1) onSearch(query.trim());
  }

  return (
    <>
      <form onSubmit={submit}>
        <label htmlFor="query" className="mb-1.5 block font-semibold">
          What the model looks for
        </label>
        <div className="flex gap-2">
          <input id="query" className="control" maxLength={200} autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button type="submit" className="button-primary" disabled={isBusy}>
            Search
          </button>
        </div>
      </form>
      <h3 className="mt-6 mb-2 font-semibold">The {tools.length} tools of the farm</h3>
      <ul tabIndex={0} aria-label="Tools of the farm" className="max-h-[25rem] overflow-y-auto border-y border-line">
        {tools.map(({ name, description }) => (
          <li key={name} className="border-line py-2.5 not-last:border-b">
            <span className="block font-mono text-sm font-semibold">{name}</span>
            <span className="block text-[15px] leading-snug text-muted">{description}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
