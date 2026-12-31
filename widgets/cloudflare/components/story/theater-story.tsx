'use client';

import { useMemo, useRef, type CSSProperties } from 'react';

import { poster, POSTER_BOX } from '@/art/posters';
import { SCENE, theater } from '@/art/theater';
import { dataOf } from '@/lib/call-tool';
import { DEPLOY } from '@/lib/site';
import type { ToolInfo } from '@/lib/tool-info';
import type { SeatMap } from '@/theater/seat-map';
import { shows, type ShowId } from '@/theater/shows';

import { Dots } from '../dots';
import { ModelContextList } from '../model-context';
import { WidgetFrame } from '../widget-frame';
import { freeSeats } from './theater-scene';
import { useStory, type Step, type Telling } from './use-story';

const at = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties;

const PICTURES: { steps: Step[]; name: string; text: string }[] = [
  { steps: ['asking', 'text'], name: 'You ask', text: 'Written out, the answer is a wall of seat numbers.' },
  { steps: ['page'], name: 'The tool sends a page', text: 'The chat shows it. Pick two seats on the map.' },
  { steps: ['picked'], name: 'You pick, the server decides', text: 'Press Hold. The page asks for the seats, the model can’t.' },
  { steps: ['held'], name: 'The model knows', text: 'The page told it, so you can go on talking.' },
];

/** The start of the page: an answer that is a page, in a chat, and a theater that shows what the server says. */
export function TheaterStory({ seatTool }: { seatTool: ToolInfo }) {
  const scene = useRef<SVGSVGElement>(null);
  const story = useStory(scene, seatTool);
  const { telling } = story;
  const drawing = useMemo(() => ({ __html: theater() }), []);

  return (
    <section className="story border-b border-line">
      <div className="story-words page pt-9 wide:pt-11">
        <h1 className="text-[clamp(2.9rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          Answers you <span className="block text-accent">can touch.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 wide:max-w-[24rem]">
          Free seats as a list are hard to read. This tool sends a seat map into the chat, and you pick your seats on it.
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-curtain="closed"
            data-show="tempest"
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="A small theater, cut open. People sit on the seats that are taken, and a light falls on the seats you pick. In front stands the box office, which is the MCP server."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-chat page">
        <Chat story={story} />
      </div>

      <div className="story-more page">
        <div className="scene-canvas">
          <div className="posters" style={at(0.782, 0.042)}>
            <Posters chosen={telling.showId} onChoose={story.chooseShow} />
          </div>
          <div className="knows" style={at(0.757, 0.684)}>
            <Picture step={telling.step} />
            <Knows story={story} />
          </div>
          <div className="start flex flex-wrap gap-2.5" style={at(0.368, 0.9)}>
            <a className="button-primary max-sm:px-5" href={DEPLOY}>
              Deploy your own
            </a>
            <a className="button-plain max-sm:px-5" href="#build">
              See the code
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

type Story = ReturnType<typeof useStory>;

/** The conversation, with the real widget in it. */
function Chat({ story: { telling, onModelContext, onToolCall } }: { story: Story }) {
  const { says, step, call, milliseconds, problem } = telling;
  const isShown = step !== 'asking' && step !== 'text';
  return (
    <div className="chat-card card">
      <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">{says}</p>
      <p className="my-2 flex min-h-6 items-center gap-x-3">
        <code className="font-mono text-[13px]">show_seats</code>
        {milliseconds ? <span className="text-sm text-muted">{Math.max(1, Math.round(milliseconds))} ms</span> : !problem && <Dots />}
      </p>
      {problem ? (
        <p role="alert" className="text-danger">
          {problem}
        </p>
      ) : (
        <div className="widget-place">
          {call && isShown ? <WidgetFrame call={call} onModelContext={onModelContext} onToolCall={onToolCall} /> : call && <AsText telling={telling} />}
        </div>
      )}
    </div>
  );
}

/** The free seats of the server's answer, written out. */
function AsText({ telling: { call } }: { telling: Telling }) {
  const { title, when, rows } = dataOf<SeatMap>(call)!;
  const free = freeSeats(rows);
  return (
    <p className="appear text-[15px] leading-relaxed">
      {title}, {when}. These {free.length} seats are free: {free.join(', ')}.
    </p>
  );
}

function Posters({ chosen, onChoose }: { chosen: ShowId; onChoose: (show: ShowId) => void }) {
  return (
    <div role="group" aria-label="Ask about another show" className="grid grid-cols-3 gap-2.5">
      {shows.map(({ id, title, day }) => (
        <button key={id} type="button" aria-pressed={id === chosen} className="poster group" onClick={() => onChoose(id)}>
          <svg className="art block w-full" viewBox={POSTER_BOX} aria-hidden="true" dangerouslySetInnerHTML={{ __html: poster(id) }} />
          <span className="block py-1.5 text-center text-[15px] leading-tight font-semibold">
            {day}
            <span className="sr-only">, {title}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Knows({ story: { telling, sitNearer, nearer } }: { story: Story }) {
  const canAsk = telling.step === 'picked' || telling.step === 'page';
  return (
    <section aria-label="What the model knows" className="card border-ask p-4">
      <h2 className="mb-1.5 text-[15px] font-bold">What the model knows</h2>
      <ModelContextList context={telling.context} />
      {telling.step !== 'held' && (
        <button type="button" disabled={!canAsk} className="mt-2.5 min-h-11 w-full rounded-full bg-ask-soft px-4 text-[15px] font-semibold text-ask hover:underline disabled:opacity-50" onClick={sitNearer}>
          {nearer}
        </button>
      )}
    </section>
  );
}

/** Where the story is, in one sentence. */
function Picture({ step }: { step: Step }) {
  const now = PICTURES.findIndex(({ steps }) => steps.includes(step));
  const { name, text } = PICTURES[now]!;
  return (
    <div className="mb-3 min-h-16" aria-live="polite">
      <p className="flex items-center gap-1.5" aria-hidden="true">
        {PICTURES.map((picture, index) => (
          <span key={picture.name} className={`h-1.5 rounded-full transition-all ${index === now ? 'w-6 bg-accent' : 'w-1.5 bg-line-strong'}`} />
        ))}
      </p>
      <p key={name} className="appear mt-1.5 text-[15px] leading-snug">
        <b className="block text-[1.05rem]">{name}</b>
        {text}
      </p>
    </div>
  );
}
