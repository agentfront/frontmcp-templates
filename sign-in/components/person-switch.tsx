'use client';

import { demoPeople } from '@/house/demo-people';
import type { Holder } from '@/lib/house-view';
import { useMyHouse } from '@/lib/my-house';

import { Portrait } from './portrait';

/** Chooses one of the made-up people. With a real provider there is only you, so there is nothing to choose. */
export function PersonSwitch({ label, holder, onPick, className = '' }: { label: string; holder: Holder; onPick: (holder: Holder) => void; className?: string }) {
  if (useMyHouse().view?.mode === 'provider') return null;
  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {demoPeople.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === holder}
            className="flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface py-1 pr-4 pl-1.5 font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
            onClick={() => onPick(id)}
          >
            <Portrait who={id} className="size-8" />
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
