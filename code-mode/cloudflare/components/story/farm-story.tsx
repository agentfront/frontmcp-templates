'use client';

import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';

import { ANSWER, farm, pilePlace, QUESTION, SCENE, sheet, SPOTS, topOfPile, type Plot } from '@/art/farm';
import { farmCss } from '@/art/farm-styles';
import { artCss } from '@/art/styles';
import type { Cost } from '@/lib/answer-both-ways';
import type { Way } from '@/lib/mcp-client';
import { questions } from '@/lib/questions';
import { DEPLOY } from '@/lib/site';

import { droneDrawing } from './motion';
import { useStory } from './use-story';

const WAYS: { way: Way; name: string; bar: string }[] = [
  { way: 'plain', name: 'One by one', bar: 'bg-ink' },
  { way: 'code', name: 'With one script', bar: 'bg-script' },
];

const TOKENS_ON_A_SHEET = 500;
const rounded = (tokens: number) => (Math.round(tokens / 100) * 100).toLocaleString('en-US');

/** The start of the page: a drone gets the answers from a farm, one call at a time and then with a script. */
export function FarmStory({ plots, toolCount }: { plots: Plot[]; toolCount: number }) {
  const scene = useRef<SVGSVGElement>(null);
  const ids = useMemo(() => plots.map(({ id }) => id), [plots]);
  const { telling, ask, replay } = useStory(ids, scene);
  const { question, way, phase, costs, most, doing, reply, lit, seen } = telling;
  const asked = questions[question]!;
  const isDone = phase !== 'flying';
  const drawing = useMemo(() => ({ __html: farm(plots) }), [plots]);

  return (
    <section className="story border-b border-line">
      <style>{artCss + farmCss(ids)}</style>
      <div className="page pt-9 wide:pt-12">
        <h1 className="text-[clamp(2.9rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          {toolCount} tools. <span className="block text-accent">One script.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-ink-2 wide:max-w-[21.5rem]">
          The model finds the tools it needs, then sends one script that calls them on your server. Only the answer comes back.
        </p>
      </div>

      <div className="scene-frame" role="img" aria-label="A farm drawn from above, with twelve fields, a water tank and an MCP server. A drone flies between it and a person with an AI chat.">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-way={way}
            data-lit={lit.join(' ')}
            data-seen={seen.join(' ')}
            data-mark={asked.id === 'harvest' ? 'coin' : 'drop'}
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
          >
            <g dangerouslySetInnerHTML={drawing} />
            <g className="trails" />
            {WAYS.map(({ way: id }) => (
              <Pile key={id} way={id} cost={costs[id]} />
            ))}
            <g className="drone" transform={`translate(${SPOTS.chat.join(' ')})`} dangerouslySetInnerHTML={droneDrawing} />
          </svg>
          <Label at={QUESTION} className="-translate-y-full rounded-2xl rounded-bl-sm bg-accent text-on-accent">
            {asked.ask}
          </Label>
          <Label at={ANSWER} className="w-max max-w-[13rem] rounded-2xl rounded-tl-sm border border-line-strong bg-surface whitespace-normal! wide:max-w-[21rem]">
            {isDone ? reply : doing ? <code className="font-mono text-[0.92em]">{doing}</code> : <Dots />}
          </Label>
        </div>
      </div>

      <div className="page story-picker">
        <p className="sr-only" aria-live="polite">
          {isDone && `${asked.ask} ${reply}`}
        </p>
        <div className="max-w-[30rem] wide:max-w-[22rem]">
          <p className="mb-2 font-semibold" id="ask-the-farm">
            Ask the farm
          </p>
          <div role="group" aria-labelledby="ask-the-farm" className="grid gap-2">
            {questions.map(({ id, ask: text }, index) => (
              <button
                key={id}
                type="button"
                aria-pressed={index === question}
                className="min-h-11 rounded-full border border-line-strong bg-surface px-4 text-left font-medium hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong"
                onClick={() => ask(index)}
              >
                {text}
              </button>
            ))}
          </div>

          <div className="card mt-4 overflow-hidden">
            <p className="flex gap-3 border-b border-line bg-raised px-4 py-2 text-sm text-muted" aria-hidden="true">
              <span className="mr-auto">How</span>
              <span className="w-10 text-right">Calls</span>
              <span className="w-24 text-right whitespace-nowrap">Tokens read</span>
            </p>
            {WAYS.map(({ way: id, name, bar }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === way}
                className="flex min-h-14 w-full flex-wrap items-center gap-x-3 px-4 pt-2 pb-3 text-left hover:text-accent not-last:border-b not-last:border-line"
                onClick={() => replay(id)}
              >
                <span className="mr-auto font-semibold">{name}</span>
                <span className="w-10 text-right text-lg font-bold tabular-nums">{costs[id]?.calls ?? '–'}</span>
                <span className="w-24 text-right text-lg font-bold tabular-nums">{costs[id] ? rounded(costs[id].tokens) : '–'}</span>
                <span className="mt-1 h-1.5 w-full rounded-full bg-raised" aria-hidden="true">
                  <i className={`reads block h-full rounded-full ${bar}`} style={{ width: `${((costs[id]?.tokens ?? 0) / most) * 100}%` }} />
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 min-h-11 text-[15px] leading-snug text-muted" role="status">
            {isDone && way === 'code' && costs.plain && costs.code ? compare(costs.plain, costs.code) : 'Counted on the real calls, at about 4 characters a token.'}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <a className="button-primary max-sm:px-5" href={DEPLOY}>
            Deploy your own
          </a>
          <a className="button-plain max-sm:px-5" href="#script">
            See the script
          </a>
        </div>
      </div>
    </section>
  );
}

/** What the two counts say, also when the usual way is the better one. */
export function compare(plain: Cost, code: Cost): string {
  if (code.calls >= plain.calls) return 'One call was enough. For a question this small, the usual way wins.';
  const saved = Math.round((1 - code.tokens / plain.tokens) * 100);
  return `${plain.calls} calls became ${code.calls}, ${saved > 0 ? `and the model read ${saved}% less` : 'but the model read more'}.`;
}

/** What the model read so far, as a pile of paper. */
function Pile({ way, cost }: { way: Way; cost?: Cost }) {
  const sheets = cost ? Math.round(cost.tokens / TOKENS_ON_A_SHEET) : 0;
  const [x, y] = topOfPile(sheets);
  return (
    <g className={`pile ${way}`} transform={pilePlace(way)}>
      {Array.from({ length: sheets }, (_, index) => (
        <g key={index} dangerouslySetInnerHTML={{ __html: sheet(index) }} />
      ))}
      {cost && (
        <text x={x} y={y - 18}>
          {(cost.tokens / 1_000).toFixed(1)}k
        </text>
      )}
    </g>
  );
}

function Label({ at, className, children }: { at: CSSProperties; className: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={at}
      className={`absolute px-2.5 py-1 text-xs leading-tight whitespace-nowrap shadow-card sm:px-3 sm:py-1.5 sm:text-[13px] wide:text-[15px] ${className}`}
    >
      {children}
    </span>
  );
}

const Dots = () => (
  <span className="thinking">
    <i />
    <i />
    <i />
  </span>
);
