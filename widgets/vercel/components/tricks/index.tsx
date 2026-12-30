'use client';

import { useMemo, useRef, useState } from 'react';

import { counter } from '@/art/counter';
import { connectFromBrowser } from '@/lib/browser-client';
import { playTrick, TRICKS, type Sent, type TrickId } from '@/lib/tricks';

import { Badge } from '../badge';
import { Window } from '../window';

type Played = Awaited<ReturnType<typeof playTrick>>;

/** Lets the visitor be a page that lies. Every button sends real requests, and shows the real answers. */
export function Tricks() {
  const [played, setPlayed] = useState<Partial<Record<TrickId, Played>>>({});
  const [chosen, setChosen] = useState<TrickId>();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const results = Object.values(played);

  async function play(ids: TrickId[]) {
    setIsBusy(true);
    setProblem(false);
    view.current?.scrollIntoView({ block: 'nearest' });
    try {
      const [withWidgets, without] = await Promise.all([connectFromBrowser(), connectFromBrowser(false)]);
      for (const id of ids) {
        setChosen(id);
        const result = await playTrick(id, { withWidgets, without });
        setPlayed((before) => ({ ...before, [id]: result }));
      }
    } catch (error) {
      console.error(error);
      setProblem(true);
    }
    setIsBusy(false);
  }

  return (
    <section id="tricks" aria-labelledby="tricks-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="tricks-title" className="title">
          A page can lie.
          <span className="block">Try it.</span>
        </h2>
        <p className="lead">Anybody can change a page in their browser. So it only asks, and the server decides which seats, how many, at what price and for how long.</p>
        <div className="mt-12 grid lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:items-start">
          <div className="card relative z-10 p-3 sm:p-5 lg:mt-10 lg:-mr-10">
            <ul>
              {TRICKS.map(({ id, name }) => (
                <li key={id}>
                  <button type="button" disabled={isBusy} aria-pressed={id === chosen} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3.5 text-left font-semibold hover:bg-raised aria-pressed:bg-accent-soft" onClick={() => void play([id])}>
                    <span className="mr-auto">{name}</span>
                    {played[id] ? <Badge kind={played[id].isStopped ? 'good' : 'bad'}>{played[id].isStopped ? 'Stopped' : 'It worked'}</Badge> : <span className="text-[15px] text-accent">Try</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-1 pt-4">
              <button type="button" className="button-primary" disabled={isBusy} onClick={() => void play(TRICKS.map(({ id }) => id))}>
                Try all of them
              </button>
              <p role="status" className="font-semibold">
                {results.length > 0 && `${results.filter(({ isStopped }) => isStopped).length} of ${results.length} stopped`}
              </p>
            </div>
          </div>
          <div ref={view} className="glow-panel min-w-0 p-1.5 max-lg:mt-4 max-sm:-mx-3 sm:p-8 lg:py-10 lg:pr-10 lg:pl-20">
            <TrickView chosen={chosen} played={chosen && played[chosen]} isBusy={isBusy} hasProblem={problem} />
          </div>
        </div>
      </div>
    </section>
  );
}

function TrickView({ chosen, played, isBusy, hasProblem }: { chosen?: TrickId; played?: Played; isBusy: boolean; hasProblem: boolean }) {
  const drawing = useMemo(() => ({ __html: counter() }), []);
  const trick = TRICKS.find(({ id }) => id === chosen);
  return (
    <Window title="What the server says" isBusy={isBusy}>
      <div className="overflow-hidden rounded-xl border border-line">
        <svg className="art mx-auto block w-full max-w-[30rem]" viewBox="-250 -185 500 345" data-lamp={played?.isStopped ? 'red' : undefined} aria-hidden="true" dangerouslySetInnerHTML={drawing} />
        <div className="min-h-[19rem] border-t border-line p-4 sm:p-5">
          {hasProblem ? (
            <p role="alert" className="text-danger">The server did not answer. Try again.</p>
          ) : trick && played ? (
            <div key={trick.id} role="status" className="appear grid gap-4">
              {played.sent.map((sent, index) => (
                <Exchange key={index} who={played.sent.length > 1 ? `Person ${index + 1}` : undefined} sent={sent} />
              ))}
              <p className="text-pretty">{played.isStopped ? trick.why : 'This worked, and that must never happen. Please report it to the maker of this template.'}</p>
            </div>
          ) : (
            <p className="py-20 text-center text-muted">{isBusy ? 'Asking the server…' : 'Choose a trick.'}</p>
          )}
        </div>
      </div>
    </Window>
  );
}

const SHOWN = 90;
const shorten = (text: string) => (text.length > SHOWN ? `${text.slice(0, SHOWN)}…` : text);

/** What was sent, and the words that came back. */
function Exchange({ who, sent: { name, input, says, isRefused } }: { who?: string; sent: Sent }) {
  return (
    <div className="grid gap-1.5">
      <p className="font-mono text-[13px] break-words">
        {who && <span className="font-sans font-semibold">{who}: </span>}
        {name} {shorten(JSON.stringify(input))}
      </p>
      <p className={`rounded-lg px-3.5 py-2.5 font-semibold break-words ${isRefused ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent-strong'}`}>{says}</p>
    </div>
  );
}
