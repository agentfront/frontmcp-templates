'use client';

import { useState } from 'react';

import type { Arrival } from '@/lib/harbour-view';
import { follow, letIn, unfollow, useFollowing } from '@/lib/page-app';
import { SHIP_NAMES, ships, type ShipName } from '@/mcp/ships';

/** Every ship: whether this page wants to hear about it, and the button that lets it in. */
export function Ships({ arrivals }: { arrivals: Arrival[] }) {
  return (
    <section aria-labelledby="ships-title" className="border-line p-4 max-lg:border-b sm:p-6 lg:border-r">
      <h3 id="ships-title" className="text-lg font-bold tracking-tight">
        Ships
      </h3>
      <ul className="mt-1 divide-y divide-line">
        {SHIP_NAMES.map((ship) => (
          <ShipRow key={ship} ship={ship} arrival={arrivals.find((candidate) => candidate.ship === ship)} />
        ))}
      </ul>
    </section>
  );
}

function ShipRow({ ship, arrival }: { ship: ShipName; arrival?: Arrival }) {
  const { cargo, from, pier } = ships.find(({ name }) => name === ship)!;
  const isFollowed = useFollowing().has(ship);
  const [isBusy, setIsBusy] = useState(false);
  const [wanted, setWanted] = useState<boolean>();
  const [problem, setProblem] = useState<string>();

  async function run(action: () => Promise<unknown>) {
    setIsBusy(true);
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setIsBusy(false);
    }
  }

  async function tick(isWanted: boolean) {
    setWanted(isWanted);
    await run(() => (isWanted ? follow(ship) : unfollow(ship)));
    setWanted(undefined);
  }

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-2.5">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-accent"
          checked={wanted ?? isFollowed}
          disabled={isBusy}
          onChange={(event) => void tick(event.target.checked)}
        />
        <span className="min-w-0 leading-snug">
          <span className="block font-semibold">
            <span className="sr-only">Tell me about the </span>
            {ship}
          </span>
          <span className="block text-[15px] text-muted">
            From {from}, with {cargo}
          </span>
        </span>
      </label>
      {arrival ? (
        <span className="text-right text-[15px] leading-snug">
          <span className="block font-semibold">At pier {pier}</span>
          <span className="block text-muted">{countLetters(arrival.letters)}</span>
        </span>
      ) : (
        <button type="button" className="button-plain min-h-11 px-4 text-[15px]" disabled={isBusy} onClick={() => void run(() => letIn(ship))}>
          Let in<span className="sr-only"> the {ship}</span>
        </button>
      )}
      {problem && (
        <p role="alert" className="col-span-2 text-[15px] text-danger">
          {problem}
        </p>
      )}
    </li>
  );
}

const countLetters = (letters?: number) => (letters === undefined ? 'Telling…' : letters === 0 ? 'No letter' : letters === 1 ? '1 letter' : `${letters} letters`);
