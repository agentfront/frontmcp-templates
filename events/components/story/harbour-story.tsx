'use client';

import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';

import { harbour, OUTSIDE, SCENE, TALK } from '@/art/harbour';
import { useMyHarbour } from '@/lib/my-harbour';
import { useFollowing } from '@/lib/page-app';
import { tellArrival, timeToArrive } from '@/lib/say';
import { DEPLOY } from '@/lib/site';

import { Badge } from '../badge';
import { Dots } from '../dots';
import { MissingHint } from '../missing-notice';
import type { Captain } from './harbour-scene';
import { useStory, type Asked, type Telling } from './use-story';

const at = ({ x, y }: { x: number; y: number }) => ({ '--x': x, '--y': y }) as CSSProperties;

const NEXT: Record<Captain | 'again', { title: string; text: string; button: string }> = {
  Aurora: { title: 'The Aurora waits outside', text: 'The chat is closed, and nobody is asking. Let her in.', button: 'Let the Aurora in' },
  Marigold: { title: 'The Marigold waits too', text: 'Nobody asked about her. See what the server does.', button: 'Let the Marigold in' },
  Pirates: { title: 'Pirates have a letter too', text: 'They made up its seal. It really goes to the same address.', button: 'Let the pirates try' },
  again: { title: 'Ask once more?', text: 'All ships go out again, and you ask the server anew.', button: 'Start again' },
};

/** The start of the page: you ask once, and the server speaks first when the ship comes in. */
export function HarbourStory() {
  const scene = useRef<SVGSVGElement>(null);
  const { telling, act } = useStory(scene);
  const { next, chat, letter, isFollowing } = telling;
  const { view } = useMyHarbour();
  const hasAskedAboutBoth = useFollowing().has('Marigold');
  const drawing = useMemo(() => ({ __html: harbour() }), []);

  return (
    <section className="story border-b border-line">
      <div className="story-words page pt-9 wide:pt-12">
        <h1 className="text-[clamp(2.9rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          Ask once. <span className="block text-accent">It tells you when.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 wide:max-w-[21.5rem]">
          Usually an AI app has to ask. Here you ask once and close the chat. Your server writes when it happens.
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-chat={chat}
            data-phone={letter ? 'lit' : 'dark'}
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="A small harbour drawn from above. On one shore stands a lighthouse on an MCP server. On the other shore, across the water, a person sleeps in a hammock beside a closed AI chat. When a ship comes in, a gull brings a sealed letter to the phone."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-talk page" data-asks={Boolean(next || view?.missing)}>
        <div className="scene-canvas">
          {view?.missing ? (
            <div className="asks-you" style={at(OUTSIDE)}>
              <MissingHint missing={view.missing} />
            </div>
          ) : (
            next && (
              <div key={next} className="asks-you appear" style={at(OUTSIDE)}>
                <NextStep step={next} text={next === 'Marigold' && hasAskedAboutBoth ? 'You ticked her too, so you hear about her.' : NEXT[next].text} problem={telling.problem} onPress={() => act(next)} />
              </div>
            )
          )}
          <div className="talk" style={at(TALK)} hidden={Boolean(view?.missing)}>
            <Talk telling={telling} />
          </div>
        </div>
      </div>

      <div className="page story-picker">
        <p className="sr-only" aria-live="polite">
          {[describe(telling), next && NEXT[next].title].filter(Boolean).join(' ')}
        </p>
        <div className="max-w-[30rem] wide:max-w-[20rem] wide:min-[1340px]:max-w-[22rem]">
          <p className="mb-2 font-semibold" id="harbour-log">
            Who gets a letter?
          </p>
          <dl aria-labelledby="harbour-log" className="card overflow-hidden">
            <Row name="The Aurora" about="You asked about her">
              <ShipState ship="Aurora" telling={telling} />
            </Row>
            <Row name="The Marigold" about={hasAskedAboutBoth ? 'You asked about her too' : 'Nobody asked'}>
              <ShipState ship="Marigold" telling={telling} />
            </Row>
            <Row name="The pirates" about="Their seal is made up">
              {telling.refusal ? <Badge kind="bad">Refused, {telling.refusal}</Badge> : telling.sailing === 'Pirates' ? <Badge kind="waiting">On their way</Badge> : <Badge kind="quiet">Not yet</Badge>}
            </Row>
          </dl>
          <p className="mt-1.5 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px] leading-snug text-muted">
            A harbour of your own.
            {isFollowing && next !== 'again' && (
              <button type="button" className="link min-h-11 font-semibold" onClick={() => act('again')}>
                Start again
              </button>
            )}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <a className="button-primary max-sm:px-5" href={DEPLOY}>
            Deploy your own
          </a>
          <a className="button-plain max-sm:px-5" href="#connect">
            Connect ChatGPT
          </a>
        </div>
      </div>
    </section>
  );
}

function Row({ name, about, children }: { name: string; about: string; children: ReactNode }) {
  return (
    <div className="flex min-h-15 items-center gap-3 px-4 py-2 not-last:border-b not-last:border-line">
      <dt className="mr-auto leading-snug">
        <span className="block font-semibold">{name}</span>
        <span className="block text-[15px] text-muted">{about}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/** What became of a ship, by the server's own words. */
function ShipState({ ship, telling: { sailing, next } }: { ship: Asked; telling: Telling }) {
  const { view } = useMyHarbour();
  const arrival = view?.arrivals.find((candidate) => candidate.ship === ship);
  if (sailing === ship) return <Badge kind="waiting">Coming in</Badge>;
  if (!arrival) return <Badge kind="quiet">{next === ship ? 'Waits outside' : 'Outside'}</Badge>;
  const letter = view?.letters.find(({ data, happenedAt }) => data.ship === ship && happenedAt >= arrival.at);
  if (letter) return <Badge kind="good">Letter in {timeToArrive(letter)}</Badge>;
  return <Badge kind="quiet">{arrival.letters ? 'To another app' : 'No letter'}</Badge>;
}

/** The one thing to press. It stands beside the ship it is about. */
function NextStep({ step, text, problem, onPress }: { step: Captain | 'again'; text: string; problem?: string; onPress: () => void }) {
  const { title, button } = NEXT[step];
  return (
    <section aria-label="Your turn" className="card border-ask p-4 sm:p-5 wide:p-4">
      <h2 className="text-lg leading-snug font-bold tracking-tight">{title}</h2>
      <p className="mt-0.5 text-[15px] leading-snug text-ink-2">{text}</p>
      {problem && (
        <p role="alert" className="mt-2 text-[15px] leading-snug text-danger">
          {problem}
        </p>
      )}
      <button type="button" className="button-primary mt-3 w-full" onClick={onPress}>
        {button}
      </button>
    </section>
  );
}

/** The chat: your question, and later the letter, in the server's own words. */
function Talk({ telling: { isFollowing, hasSpoken, letter, refusal, note, chat } }: { telling: Telling }) {
  const asleep = hasSpoken ? 'You read it, and closed the chat again.' : 'The chat is closed. The server writes when she is in.';
  return (
    <>
      <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">Tell me when the Aurora comes in.</p>
      <div className="mt-2 rounded-2xl rounded-bl-sm border border-line-strong bg-surface px-3.5 py-2.5 shadow-card">
        {letter ? (
          <div key="letter" className="appear">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <code className="font-mono text-[13px]">{letter.event}</code>
              <Badge kind="good">Seal is right</Badge>
            </p>
            <p className="mt-1 leading-snug font-semibold">{tellArrival(letter)}</p>
            <p className="mt-1 text-[15px] leading-snug text-muted">You did not ask again. The server spoke first, {timeToArrive(letter)} after she came in.</p>
          </div>
        ) : refusal ? (
          <p key="refusal" className="appear text-[15px] leading-snug">
            The pirates wrote that the Aurora has nothing on board. The seal was wrong, so the app answered <code className="font-mono text-[13px]">{refusal}</code> and told you nothing.
          </p>
        ) : note ? (
          <p key="note" className="appear text-[15px] leading-snug">
            {note}
          </p>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <code className="font-mono text-[13px]">events/subscribe</code>
              {isFollowing ? <Badge kind="good">Following</Badge> : <Dots />}
            </p>
            {isFollowing && <p className="mt-1 text-[15px] leading-snug">{chat === 'asleep' ? asleep : 'I asked the server once. You can close this chat now.'}</p>}
          </>
        )}
      </div>
    </>
  );
}

function describe({ letter, refusal, note, isFollowing, problem }: Telling): string {
  if (problem) return problem;
  if (letter) return `A letter came. ${tellArrival(letter)}`;
  if (refusal) return `The letter of the pirates was refused with ${refusal}.`;
  return note ?? (isFollowing ? 'The server will tell you when the Aurora comes in.' : '');
}
