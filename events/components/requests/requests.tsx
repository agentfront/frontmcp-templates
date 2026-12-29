'use client';

import { useState } from 'react';

import type { Exchange } from '@/lib/ai-app';
import type { Letter } from '@/lib/harbour-view';
import { sendAgain, sendChanged, sendForgery, sendLate, type Sent } from '@/lib/letters';
import { useMyHarbour } from '@/lib/my-harbour';
import { ask, follow, letIn, letterAbout, unfollow, useFollowing } from '@/lib/page-app';

const SHIP = 'Kestrel';

/** What the window beside the list shows: a request of the page, or a letter to it. */
export type Wire =
  | { kind: 'request'; meaning: string; exchange: Exchange }
  | { kind: 'letter'; meaning: string; headers: Record<string, string>; body: string; status: number };

interface RequestsProps {
  isBusy: boolean;
  onRun: (step: () => Promise<Wire>) => void;
}

const asWire = (meaning: string, { headers, body }: Letter): Wire => ({ kind: 'letter', meaning, headers, body, status: 200 });

/** The page needs a letter before it can spoil one. */
async function anyLetter(): Promise<Letter> {
  const known = letterAbout(SHIP);
  if (known) return known;
  await follow(SHIP);
  const letter = await letIn(SHIP);
  if (!letter) throw new Error('No letter came yet. Try again.');
  return letter;
}

const TRICKS: { name: string; run: () => Promise<Sent>; meaning: string }[] = [
  { name: 'Change a word', run: async () => sendChanged(await anyLetter()), meaning: 'Someone changed the cargo on the way. The seal belongs to the old words, so the app refuses it.' },
  { name: 'Make up a seal', run: () => sendForgery({ ship: SHIP, cargo: 'nothing at all', pier: 13 }), meaning: 'Everything looks right, but the seal was made with another secret.' },
  { name: 'Send an old one', run: async () => sendLate(await anyLetter()), meaning: 'The seal is right, but the letter is ten minutes old. So nobody can keep a letter and use it later.' },
  { name: 'Send it twice', run: async () => sendAgain(await anyLetter()), meaning: 'The app says thank you, so the server stops sending. It knows the id already, and shows the letter once.' },
];

/** The whole life of a subscription, step by step, and what a wrong letter gets. */
export function Requests({ isBusy, onRun }: RequestsProps) {
  const isFollowed = useFollowing().has(SHIP);
  const isIn = useMyHarbour().view?.arrivals.some(({ ship }) => ship === SHIP) ?? false;
  const [spoiled, setSpoiled] = useState<string>();

  const steps = [
    {
      title: 'What can happen here?',
      code: 'events/list',
      button: 'Ask the server',
      run: async (): Promise<Wire> => ({ kind: 'request', meaning: 'The events of this server, with what you may ask for and what a letter says.', exchange: await ask('events/list') }),
    },
    {
      title: `Tell me about the ${SHIP}.`,
      code: 'events/subscribe',
      button: isFollowed ? 'Ask once more' : 'Subscribe',
      run: async (): Promise<Wire> => ({
        kind: 'request',
        meaning: 'The app gives an address and a secret of its own. Before refreshBefore, it asks again if it still wants to know.',
        exchange: await follow(SHIP),
      }),
    },
    {
      title: isIn ? `The ${SHIP} is in.` : `The ${SHIP} comes in.`,
      code: 'ship.arrived',
      button: isIn ? 'Show the letter' : 'Let her in',
      run: async (): Promise<Wire> => {
        const letter = isIn ? letterAbout(SHIP) : await letIn(SHIP);
        if (!letter) throw new Error(`The ${SHIP} is in, and no letter came: this page did not ask about her. Subscribe first, then send all ships out again above.`);
        return asWire('Now the server speaks first: a signed request to the address of the app.', letter);
      },
    },
    {
      title: 'I don’t need to know any more.',
      code: 'events/unsubscribe',
      button: 'Unsubscribe',
      run: async (): Promise<Wire> => ({ kind: 'request', meaning: 'From now on, this app hears nothing about her.', exchange: await unfollow(SHIP) }),
    },
  ];

  return (
    <>
      <ol className="border-b border-line">
        {steps.map(({ title, code, button, run }) => (
          <li key={code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-line py-3">
            <p className="min-w-0 leading-snug">
              <span className="block font-semibold">{title}</span>
              <span className="block font-mono text-sm text-muted">{code}</span>
            </p>
            <button type="button" className="button-plain min-h-11 px-4 text-[15px]" disabled={isBusy} onClick={() => onRun(run)}>
              {button}
            </button>
          </li>
        ))}
      </ol>
      <fieldset className="mt-5" disabled={isBusy}>
        <legend className="mb-2 text-[15px] font-semibold">Or try to fool the app</legend>
        <div className="flex flex-wrap gap-2">
          {TRICKS.map(({ name, run, meaning }) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === spoiled}
              className="min-h-11 rounded-full border border-line-strong px-4 text-[15px] hover:border-accent hover:text-accent"
              onClick={() => {
                setSpoiled(name);
                onRun(async () => {
                  const { headers, body, status } = await run();
                  return { kind: 'letter', meaning, headers, body, status };
                });
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
