'use client';

import { useRef, useState } from 'react';

import { tricks } from '@/art/tricks';
import type { Attack, AttackResult } from '@/house/attacks';
import type { Holder } from '@/lib/house-view';
import { tryAttack, useMyHouse } from '@/lib/my-house';

import { Badge } from '../badge';
import { SignInFirst } from '../sign-in-first';
import { ATTACK_WORDS } from './attack-words';
import { AttackView } from './attack-view';

const ATTACKS = Object.keys(ATTACK_WORDS) as Attack[];

/** Lets the visitor try to break in, against the real server. */
export function BreakIn() {
  const { view } = useMyHouse();
  const isProvider = view?.mode === 'provider';
  const attacker: Holder | undefined = isProvider ? view.people[0]?.holder : 'mia';
  const isCaretaker = Boolean(isProvider && view.people[0]?.isCaretaker);

  return (
    <section id="break-in" aria-labelledby="break-in-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="break-in-title" className="title">
          Try to get in.
          <span className="block">Really.</span>
        </h2>
        <p className="lead">{isProvider ? 'You have a key of your own, and you want more than that.' : 'You are Mia now, and you want more than your own mailbox.'} Each button sends a real request to this server, and shows its real answer.</p>
        {view?.missing ? (
          <p className="card mx-auto mt-12 max-w-xl p-8 text-center text-muted">This part works as soon as people can sign in.</p>
        ) : attacker ? (
          <Tries attacker={attacker} isCaretaker={isCaretaker} />
        ) : (
          <div className="mt-12">
            <SignInFirst>Most of these tries start from a key, so you need one first.</SignInFirst>
          </div>
        )}
      </div>
    </section>
  );
}

function Tries({ attacker, isCaretaker }: { attacker: Holder; isCaretaker: boolean }) {
  const [results, setResults] = useState<Partial<Record<Attack, AttackResult>>>({});
  const [shown, setShown] = useState<Attack>();
  const [busy, setBusy] = useState<Attack | 'all'>();
  const [problem, setProblem] = useState<string>();
  const stage = useRef<HTMLDivElement>(null);
  // For a caretaker, calling the caretaker's tool is no break-in
  const offered = ATTACKS.filter((attack) => !(isCaretaker && attack === 'hidden-tool'));
  const done = offered.flatMap((attack) => results[attack] ?? []);
  const stopped = done.filter(({ isStopped }) => isStopped).length;

  async function run(attacks: Attack[], marker: Attack | 'all') {
    setBusy(marker);
    setProblem(undefined);
    stage.current?.scrollIntoView({ block: 'nearest' });
    try {
      for (const attack of attacks) {
        setShown(attack);
        const result = await tryAttack(attack, attacker);
        setResults((before) => ({ ...before, [attack]: result }));
      }
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <div className="mt-12 grid lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:items-start">
      <div className="card relative z-10 min-w-0 p-4 sm:p-5 lg:mt-10 lg:-mr-10">
        <ul className="grid gap-1">
          {offered.map((attack) => (
            <li key={attack}>
              <button
                type="button"
                aria-pressed={attack === shown}
                disabled={Boolean(busy)}
                className="grid min-h-16 w-full grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-transparent px-2 py-1.5 text-left hover:border-line-strong aria-pressed:border-accent aria-pressed:bg-accent-soft"
                onClick={() => void run([attack], attack)}
              >
                <svg className="art h-12 w-full" viewBox="0 0 96 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: tricks[attack] }} />
                <span className="leading-snug font-semibold">{ATTACK_WORDS[attack].title(attacker)}</span>
                <Verdict result={results[attack]} />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
          <button type="button" className="button-primary" disabled={Boolean(busy)} onClick={() => void run(offered, 'all')}>
            {busy === 'all' ? 'Trying…' : 'Try all of them'}
          </button>
          <p role="status" className="font-semibold">
            {done.length > 0 && `${stopped} of ${done.length} stopped`}
          </p>
        </div>
      </div>
      <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
        <AttackView attack={shown} attacker={attacker} result={shown && results[shown]} isBusy={Boolean(busy)} problem={problem} />
      </div>
    </div>
  );
}

function Verdict({ result }: { result?: AttackResult }) {
  if (!result) return <span className="pr-2 text-[15px] font-semibold text-accent">Try</span>;
  return <Badge kind={result.isStopped ? 'good' : 'bad'}>{result.isStopped ? 'Stopped' : 'Got in'}</Badge>;
}
