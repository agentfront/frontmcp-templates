'use client';

import { useEffect, useRef, useState } from 'react';

import { demoPeople } from '@/house/demo-people';
import type { Holder } from '@/lib/house-view';
import { signInAs, useMyHouse, visit } from '@/lib/my-house';
import { useSeen } from '@/lib/use-seen';

import { MissingNotice } from '../missing-notice';
import { SignInFirst } from '../sign-in-first';
import { AnswerCard } from './answer-card';

/** The same question, once for each person, side by side. */
export function Answers() {
  const { view, visits } = useMyHouse();
  const [isAsking, setIsAsking] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [hasFailed, setHasFailed] = useState(false);
  const section = useRef<HTMLElement>(null);
  const isDemo = view?.mode !== 'provider';
  const holders: Holder[] = isDemo ? demoPeople.map(({ id }) => id) : view.people.map(({ holder }) => holder);

  async function askAgain() {
    setIsAsking(true);
    setProblem(undefined);
    await Promise.all(holders.map(async (holder) => visit(holder, isDemo ? (await signInAs(holder)).took : undefined))).catch((error: Error) => setProblem(error.message));
    setIsAsking(false);
  }

  useEffect(() => setHasFailed(window.location.search.includes('sign-in=failed')), []);

  // The film above asks for all three. Whoever is still missing when this part comes into view is asked now
  const unasked = holders.filter((holder) => !visits[holder]).join();
  const isReady = useSeen(section) && Boolean(view) && !view?.missing;
  useEffect(() => {
    if (!isReady || !unasked) return;
    for (const holder of unasked.split(',') as Holder[]) visit(holder).catch((error: Error) => setProblem(error.message));
  }, [isReady, unasked]);

  return (
    <section id="answers" ref={section} aria-labelledby="answers-title" className="page py-16 sm:py-24">
      <h2 id="answers-title" className="title">
        One question.
        <span className="block">{isDemo ? 'Three real answers.' : 'Your real answer.'}</span>
      </h2>
      <p className="lead">
        Nobody says whose mailbox they mean, and no tool asks. The server reads it from the key, and lists only the tools this person may use.
      </p>
      {view?.missing ? (
        <MissingNotice missing={view.missing} />
      ) : (
        <div className="glow-panel mx-auto mt-12 max-w-6xl p-3 sm:p-8">
          {hasFailed && holders.length === 0 && (
            <p role="alert" className="card mx-auto mb-4 max-w-md border-danger p-4 text-center text-danger">
              The sign-in did not work. Try it again.
            </p>
          )}
          {holders.length === 0 ? (
            <SignInFirst>Sign in, and this page shows what the server answers you.</SignInFirst>
          ) : (
            <>
              <ul className={isDemo ? 'grid gap-3 lg:grid-cols-3 lg:gap-5' : 'mx-auto grid max-w-lg'}>
                {holders.map((holder) => (
                  <AnswerCard key={holder} holder={holder} visit={visits[holder]} />
                ))}
              </ul>
              <div className="mt-5 text-center">
                <button type="button" className="button-plain" disabled={isAsking} onClick={() => void askAgain()}>
                  {isAsking ? 'Asking…' : isDemo ? 'Ask as all three again' : 'Ask again'}
                </button>
              </div>
            </>
          )}
          {problem && (
            <p role="alert" className="mt-4 text-center text-danger">
              {problem}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
