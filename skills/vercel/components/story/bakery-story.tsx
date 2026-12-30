'use client';

import { useMemo, useRef, type CSSProperties } from 'react';

import { bakery, SCENE } from '@/art/bakery';
import { inShort } from '@/lib/in-short';
import { DEPLOY } from '@/lib/site';

import { Bread } from '../bread';
import { Dots } from '../dots';
import { CHATS, useStory, type Told } from './use-story';

const at = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties;

const PICTURES = [
  { name: 'The model bakes as it learned to', text: 'In most ovens that is right. In this one it is too much.' },
  { name: 'You write your way down', text: 'One folder with a Markdown file: how much water, how long, how hot.' },
  { name: 'An app reads it', text: 'First one line about each recipe, then the recipe, then the page about the oven.' },
  { name: 'Baked the way you wrote it', text: 'Change one line in the file, and the next chat bakes the new way.' },
];

function placeIn({ side, isBaking, done }: Told): number {
  if (side === 'with') return isBaking || !done.includes('with') ? 2 : 3;
  return done.includes('without') && !isBaking ? 1 : 0;
}

/** The start of the page: one question, two breads, and a bakery that shows every step. */
export function BakeryStory() {
  const scene = useRef<SVGSVGElement>(null);
  const { told, play } = useStory(scene);
  const drawing = useMemo(() => ({ __html: bakery() }), []);

  return (
    <section className="story border-b border-line">
      <div className="story-words page pt-9 wide:pt-10">
        <h1 className="text-[clamp(2.35rem,4.6vw,3.45rem)] leading-[1.04] font-bold tracking-[-0.036em]">
          The model knows <span className="wide:block">how to bake.</span> <span className="block text-accent">It doesn’t know <span className="wide:block">your oven.</span></span>
        </h1>
        <p className="mt-4 max-w-[32rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 wide:max-w-[23rem]">
          Tools are what an AI app can do. A skill is how you do it, written in Markdown, and your MCP server hands it out.
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-recipe="closed"
            data-oven="off"
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="A bakery, cut open. It is the MCP server. The kitchen with its table, fridge, counter and big oven is the tools, and the recipe book on the shelf is the skills. A customer waits at the counter."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-chat page">
        <Chat told={told} onPlay={play} />
      </div>

      <div className="story-more page">
        <div className="scene-canvas">
          <Breads told={told} />
          <div className="now" style={at(0.762, 0.7)}>
            <Now place={placeIn(told)} />
          </div>
          <div className="start flex flex-wrap gap-2.5" style={at(0.36, 0.905)}>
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

/** The question, the calls as they are answered, and the next thing to press. */
function Chat({ told, onPlay }: { told: Told; onPlay: (side: 'without' | 'with') => void }) {
  const { side, isBaking, calls, says, problem } = told;
  const next = side === 'with' || says ? 'with' : 'without';
  return (
    <div className="chat-card card p-3.5">
      <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">{CHATS.without.question}</p>
      {side && (
        <div className="mt-3 px-0.5">
          <ol aria-label="What the model did" className="flex min-h-7 flex-wrap items-center gap-1.5">
            {calls.map((words, index) => (
              <li key={index} className={`appear rounded-md px-2 py-0.5 text-[13px] font-medium ${words.startsWith('read') ? 'bg-accent-soft text-accent-strong' : 'bg-raised text-ink-2'}`}>
                {words}
              </li>
            ))}
            {isBaking && (
              <li>
                <Dots />
              </li>
            )}
          </ol>
          <p role="status" className="mt-2.5 text-[15px] leading-snug font-semibold">
            {says}
          </p>
          {problem && (
            <p role="alert" className="mt-2.5 text-[15px] leading-snug text-danger">
              {problem}
            </p>
          )}
        </div>
      )}
      <div className="mt-3 grid gap-2">
        <button type="button" className={next === 'without' ? 'button-primary px-4!' : 'button-plain px-4!'} disabled={isBaking} onClick={() => onPlay('without')}>
          Bake without the recipe
        </button>
        <button type="button" className={next === 'with' ? 'button-primary px-4!' : 'button-plain px-4!'} disabled={isBaking} onClick={() => onPlay('with')}>
          Bake with the recipe
        </button>
      </div>
      {!side && (
        <p className="px-0.5 pt-3 text-[14px] leading-snug text-muted">
          The kitchen is made up. The steps are not: {CHATS.without.model} took them in two real chats, and each press sends them to this server again.
        </p>
      )}
    </div>
  );
}

/** What came out, large with the recipe, and beside it without. */
function Breads({ told: { breads, side, isBaking } }: { told: Told }) {
  const isWaiting = (one: string) => isBaking && side === one;
  return (
    <>
      <figure className="with-recipe" data-waiting={isWaiting('with')} style={at(0.64, 0.01)}>
        <Bread baked={breads.with} id="story-with" />
        <figcaption>
          <b>With your recipe</b> <span>{inShort(breads.with)}</span>
        </figcaption>
      </figure>
      <figure className="without-recipe" data-waiting={isWaiting('without')} style={at(0.868, 0.125)}>
        <Bread baked={breads.without} id="story-without" />
        <figcaption>
          <b>Without it</b> <span>{inShort(breads.without)}</span>
        </figcaption>
      </figure>
    </>
  );
}

/** Where the story is, in one sentence. */
function Now({ place }: { place: number }) {
  const { name, text } = PICTURES[place]!;
  return (
    <div className="card p-4">
      <p className="flex items-center gap-1.5" aria-hidden="true">
        {PICTURES.map((one, index) => (
          <span key={one.name} className={`h-1.5 rounded-full transition-all ${index === place ? 'w-6 bg-accent' : 'w-1.5 bg-line-strong'}`} />
        ))}
      </p>
      <div aria-live="polite">
        <p key={name} className="appear mt-2 text-[15px] leading-snug text-pretty">
          <b className="block text-[1.05rem]">{name}</b>
          {text}
        </p>
      </div>
    </div>
  );
}
