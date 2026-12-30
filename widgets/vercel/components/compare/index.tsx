'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { connectFromBrowser } from '@/lib/browser-client';
import { callTool, dataOf, resultOf, type FinishedCall } from '@/lib/call-tool';
import { textOf, type ToolInfo } from '@/lib/tool-info';
import { useSeen } from '@/lib/use-seen';
import type { SeatMap } from '@/theater/seat-map';

import { freeSeats } from '../story/theater-scene';
import { WidgetFrame } from '../widget-frame';
import { Window } from '../window';

const INPUT = { showId: 'tempest', people: 4 };

interface ListedTool {
  name: string;
  isForPage: boolean;
}

interface Both {
  words: SeatMap;
  shown: FinishedCall;
  listedWithout: ListedTool[];
  listedWith: ListedTool[];
}

async function listTools(showsWidgets: boolean): Promise<ListedTool[]> {
  const { tools } = await (await connectFromBrowser(showsWidgets)).listTools();
  return tools.map(({ name, _meta }) => {
    const { visibility } = (_meta?.ui ?? {}) as { visibility?: string[] };
    return { name, isForPage: visibility?.join() === 'app' };
  });
}

async function askBoth(seatTool: ToolInfo): Promise<Both> {
  const plain = await connectFromBrowser(false);
  const [words, shown, listedWithout, listedWith] = await Promise.all([plain.callTool({ name: seatTool.name, arguments: INPUT }), callTool(seatTool, INPUT), listTools(false), listTools(true)]);
  if (words.isError || !dataOf(shown.call)) throw new Error(textOf(words) || shown.call.errorText || textOf(resultOf(shown.call)));
  return { words: words.structuredContent as unknown as SeatMap, shown, listedWithout, listedWith };
}

/** One question to one server, from an app that shows widgets and from one that does not. */
export function Compare({ seatTool }: { seatTool: ToolInfo }) {
  const section = useRef<HTMLElement>(null);
  const [both, setBoth] = useState<Both>();
  const [problem, setProblem] = useState(false);
  const isSeen = useSeen(section);

  useEffect(() => {
    if (isSeen) askBoth(seatTool).then(setBoth, (error) => (console.error(error), setProblem(true)));
  }, [isSeen, seatTool]);

  return (
    <section id="compare" ref={section} aria-labelledby="compare-title" className="page py-16 sm:py-24">
      <h2 id="compare-title" className="title">
        Find four seats together.
        <span className="block">Read first, then look.</span>
      </h2>
      <p className="lead">Two apps ask the same server the same question. Each one says what it can show, and gets the answer and the tools that fit.</p>
      {problem ? (
        <p role="alert" className="card mx-auto mt-12 max-w-md p-5 text-center text-danger">The server did not answer. Reload to ask again.</p>
      ) : (
        <div className="glow-panel mx-auto mt-12 grid max-w-6xl gap-3 p-1.5 max-sm:-mx-3 sm:p-8 lg:grid-cols-2 lg:gap-5">
          <Window title="An app without widgets" isBusy={!both}>
            <Question />
            {both ? <Written map={both.words} /> : <Waiting />}
            {both && <Listed tools={both.listedWithout}>It never hears of the other two tools. They are only for pages.</Listed>}
          </Window>
          <Window title="An app with widgets" isBusy={!both}>
            <Question />
            <div className="mt-3 min-h-[455px] lg:min-h-[548px]">{both ? <WidgetFrame call={both.shown.call} isWide /> : <Waiting />}</div>
            {both && <Listed tools={both.listedWith}>The app gives its model the first two. The others are for the page.</Listed>}
          </Window>
        </div>
      )}
    </section>
  );
}

const Question = () => <p className="mt-2 ml-auto w-fit max-sm:mr-2.5 sm:mt-0 rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">Four seats together for Friday, please.</p>;
const Waiting = () => <p className="py-16 text-center text-muted">Asking the server…</p>;

/** The server's own words, and all free seats, as one would have to read them. */
function Written({ map: { summary, rows } }: { map: SeatMap }) {
  const free = freeSeats(rows);
  return (
    <div className="mt-3 px-2.5 sm:px-0 lg:min-h-[548px]">
      <p className="font-semibold">All {free.length} free seats, written out</p>
      <p className="mt-1 font-mono text-[15px] leading-[2.3] text-ink-2 lg:text-[19px]">{free.join(' ')}</p>
      <p className="mt-6 font-semibold">So the tool helps, and says it like this</p>
      <p className="mt-1 text-pretty">{summary}</p>
    </div>
  );
}

function Listed({ tools, children }: { tools: ListedTool[]; children: ReactNode }) {
  const inOrder = [...tools].sort((one, other) => Number(one.isForPage) - Number(other.isForPage));
  return (
    <div className="mt-4 border-t max-sm:mx-2.5 max-sm:pb-3 border-line pt-4 lg:min-h-[17rem]">
      <p className="text-[15px] text-muted">What the server lists for it</p>
      <ul className="mt-2 grid gap-1.5">
        {inOrder.map(({ name, isForPage }) => (
          <li key={name} className={`flex min-h-9 items-center justify-between gap-3 rounded-lg px-3 font-mono text-[13px] ${isForPage ? 'bg-ask-soft font-semibold text-ask' : 'bg-raised'}`}>
            {name}
            {isForPage && <span className="font-sans">only for the page</span>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[15px] leading-snug text-ink-2">{children}</p>
    </div>
  );
}
