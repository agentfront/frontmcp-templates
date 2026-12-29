'use client';

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';

import { cashPiles, railway, SCENE, TALK, YOU } from '@/art/railway';
import type { RequestView } from '@/lib/desk-view';
import { useMyDesk } from '@/lib/my-desk';
import { DEPLOY } from '@/lib/site';
import { formatEuros } from '@/mcp/money';

import { Countdown } from '../countdown';
import { DecisionButtons } from '../decision-buttons';
import { StatusBadge } from '../status-badge';
import { questions } from './questions';
import { useStory, type Telling } from './use-story';

const at = ({ left, top }: { left: string; top: string }) => ({ '--left': left, '--top': top }) as CSSProperties;

/** The start of the page: refunds are trains, and the large ones stop until the visitor says yes. */
export function RefundStory({ limit }: { limit: string }) {
  const scene = useRef<SVGSVGElement>(null);
  const { telling, ask, startAgain } = useStory(scene);
  const { question, isRunning, signal, call, held, underway, intro, note } = telling;
  const { view, clockAhead } = useMyDesk();
  const requests = view?.requests ?? [];
  const waiting = requests.find(({ id, status }) => id === held && status === 'waiting');
  const drawing = useMemo(() => ({ __html: railway(limit) }), [limit]);

  const arrived = requests.filter(({ id, status }) => status === 'paid' && !underway.includes(id));
  const paidCents = sum(arrived);
  useEffect(() => {
    scene.current!.querySelector('.cash')!.innerHTML = cashPiles(paidCents);
  }, [paidCents]);

  return (
    <section className="story border-b border-line">
      <div className="page pt-9 wide:pt-12">
        <h1 className="text-[clamp(2.9rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          Your AI asks. <span className="block text-accent">You decide.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 min-[900px]:max-w-[26rem] wide:max-w-[21.5rem]">
          The AI refunds up to {limit} by itself. For more, it stops and waits for you. One yes pays one refund, once.
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-signal={signal}
            data-asks={Boolean(waiting)}
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="A small railway drawn from above. Refunds are trains from an AI chat to a cash office. Large ones stop at a red signal, where a person decides."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-talk page" data-asks={Boolean(waiting)}>
        <div className="scene-canvas">
          {waiting && (
            <div className="asks-you appear" style={at(YOU)}>
              <AsksYou request={waiting} clockAhead={clockAhead} />
            </div>
          )}
          <div className="talk" style={at(TALK)}>
            <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">
              {questions[question]!.says}
            </p>
            {(call || note) && <Answer call={call} intro={intro} note={note} />}
          </div>
        </div>
      </div>

      <div className="page story-picker">
        <p className="sr-only" aria-live="polite">
          {waiting
            ? `The AI asks you: refund ${formatEuros(waiting.cents)} to ${waiting.passenger}? Answer with the buttons Yes or No.`
            : [intro, call?.summary, note].filter(Boolean).join(' ')}
        </p>
        <div className="max-w-[30rem] wide:max-w-[20rem] wide:min-[1340px]:max-w-[22rem]">
          <p className="mb-2 font-semibold" id="ask-for-a-refund">
            Ask the AI for a refund
          </p>
          <div role="group" aria-labelledby="ask-for-a-refund" className="grid gap-2">
            {questions.map(({ name }, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={index === question}
                className="min-h-11 rounded-full border border-line-strong bg-surface px-4 text-left font-medium hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong"
                onClick={() => ask(index)}
              >
                {name}
              </button>
            ))}
          </div>

          <dl className="card mt-4 overflow-hidden">
            <Tally name="Paid by the AI alone" requests={arrived.filter(({ allowedBy }) => allowedBy === 'limit')} />
            <Tally name="Paid after your yes" requests={arrived.filter(({ allowedBy }) => allowedBy === 'person')} />
          </dl>
          <p className="mt-1.5 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px] leading-snug text-muted">
            Your own desk.
            {!isRunning && requests.length > 0 && (
              <button type="button" className="link min-h-11 font-semibold" onClick={startAgain}>
                Empty it and start again
              </button>
            )}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <a className="button-primary max-sm:px-5" href={DEPLOY}>
            Deploy your own
          </a>
          <a className="button-plain max-sm:px-5" href="#desk">
            Open your desk
          </a>
        </div>
      </div>
    </section>
  );
}

const sum = (requests: RequestView[]) => requests.reduce((total, { cents }) => total + cents, 0);

function Tally({ name, requests }: { name: string; requests: RequestView[] }) {
  return (
    <div className="flex min-h-12 items-center gap-3 px-4 not-last:border-b not-last:border-line">
      <dt className="mr-auto font-semibold">{name}</dt>
      <dd className="text-lg font-bold tabular-nums">{formatEuros(sum(requests))}</dd>
    </div>
  );
}

/** What the person at the signal is asked. Nothing happens until they press a button. */
function AsksYou({ request, clockAhead }: { request: RequestView; clockAhead: number }) {
  const { cents, passenger, trip, whatHappened, endsAt } = request;
  return (
    <section aria-label="The AI asks you" className="card border-ask p-4 sm:p-5 wide:p-4">
      <h2 className="text-lg leading-snug font-bold tracking-tight">
        Refund {formatEuros(cents)} to {passenger}?
      </h2>
      <p className="mt-0.5 text-[15px] leading-snug text-ink-2 max-sm:hidden">
        {trip}. {whatHappened}
      </p>
      <div className="mt-3">
        <DecisionButtons request={request} />
      </div>
      <p className="mt-2 text-sm text-muted">
        <Countdown endsAt={endsAt!} clockAhead={clockAhead} /> left. Without your yes, nothing is paid.
      </p>
    </section>
  );
}

/** The AI's call, and the server's own words. */
function Answer({ call, intro, note }: Pick<Telling, 'call' | 'intro' | 'note'>) {
  return (
    <div className="mt-2 rounded-2xl rounded-bl-sm border border-line-strong bg-surface px-3.5 py-2.5 shadow-card">
      {intro && <p className="mb-1 text-[15px] leading-snug text-muted">{intro}</p>}
      {call && (
        <>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <code className="font-mono text-[13px]">
              refund_ticket {call.ticketId} €{call.amount}
            </code>
            {call.status ? <StatusBadge status={call.status} /> : <Dots />}
          </p>
          {call.summary && <p className="mt-1 text-[15px] leading-snug">{call.summary}</p>}
        </>
      )}
      {note && <p className="mt-1 text-[15px] leading-snug text-muted">{note}</p>}
    </div>
  );
}

const Dots = () => (
  <span className="thinking">
    <i />
    <i />
    <i />
  </span>
);
