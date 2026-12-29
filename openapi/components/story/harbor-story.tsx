'use client';

import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';

import { ANSWER, API_LABEL, askArc, callArc, harbor, labelOf, QUESTION, SCENE } from '@/art/harbor';
import { harborCss, hotelCss } from '@/art/harbor-styles';
import { artCss } from '@/art/styles';
import type { ApiOperation } from '@/lib/api-operations';
import { DEPLOY } from '@/lib/site';

import { MethodBadge } from '../method-badge';
import { ChosenFile } from './chosen-file';
import { conversations } from './conversations';
import { useStory } from './use-story';

/** The start of the page: a crane takes the operations you tick to the MCP server, and a person asks about them. */
export function HarborStory({ operations }: { operations: ApiOperation[] }) {
  const scene = useRef<SVGSVGElement>(null);
  const { ticked, telling, toggle } = useStory(operations, scene);
  const { index, phase, reply, lit, milliseconds } = telling;
  const asked = operations[index]!;
  const question = conversations[asked.id]?.question ?? `Can you use ${asked.toolName}?`;
  const isDone = phase === 'told' || phase === 'failed';
  const chosen = operations.filter(({ id }) => ticked.has(id));

  const cargo = operations.map(({ id, method }) => ({ method, name: conversations[id]?.crate ?? id }));
  const drawing = useMemo(() => ({ __html: harbor(cargo) }), [operations]);
  const served = operations.flatMap(({ isServed }, column) => (isServed ? [column] : [])).join(' ');

  return (
    <>
      <section className="story border-b border-line">
        <style>{artCss + hotelCss + harborCss}</style>
        <div className="page pt-9 wide:pt-12">
          <h1 className="text-[clamp(2.7rem,6.2vw,4.5rem)] leading-[1.02] font-bold tracking-[-0.038em]">
            Your API, <span className="wide:block">now in every</span> <span className="text-accent">AI chat.</span>
          </h1>
          <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-ink-2 wide:max-w-[21rem]">
            Bring its OpenAPI file and tick what the model may see. The rest stays on your side of the water.
          </p>
        </div>

        <div className="scene-frame" role="img" aria-label={describeScene(chosen)}>
          <div className="scene-canvas">
            <svg
              ref={scene}
              className="art scene"
              data-tools={served}
              data-lit={lit.join(' ')}
              data-phase={phase}
              data-active={phase === 'looking' ? index : undefined}
              viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            >
              <g dangerouslySetInnerHTML={drawing} />
              <path className="arc ask-arc" d={askArc(index)} />
              <path className="arc call-arc" d={callArc(index)} />
              <g className="mover">
                <circle className="halo" r="15" />
                <circle className="dot" r="6.5" />
              </g>
            </svg>
            <Label at={QUESTION} className="-translate-x-full rounded-2xl rounded-br-sm bg-accent text-on-accent">
              {question}
            </Label>
            <Label at={ANSWER} className="w-max max-w-[11.5rem] rounded-2xl rounded-tr-sm border border-line-strong bg-surface whitespace-normal! wide:max-w-[19rem]">
              {isDone ? reply : <Dots />}
            </Label>
            <Label at={labelOf(index)} isHidden={phase !== 'looking' && !lit.length} className="-translate-x-1/2 -translate-y-full border border-line-strong bg-surface font-mono">
              {asked.toolName}
              {milliseconds !== undefined && <span className="ml-2 text-accent">{Math.max(1, Math.round(milliseconds))} ms</span>}
            </Label>
            <Label at={API_LABEL} isHidden={!lit.length} className="-translate-x-1/2 -translate-y-full border border-line-strong bg-surface font-mono">
              {asked.method} {asked.path} <span className="text-accent">200</span>
            </Label>
          </div>
        </div>

        <div className="page story-picker">
          <p className="sr-only" aria-live="polite">
            {isDone && `${question} ${reply}`}
          </p>
          <fieldset className="max-w-[30rem] wide:max-w-[21.5rem]">
            <legend className="mb-1.5 font-semibold">What may the model see?</legend>
            <ul>
              {operations.map((operation, column) => (
                <li key={operation.id} className="border-t border-line last:border-b">
                  <label className="flex min-h-10 cursor-pointer items-center gap-3 font-medium max-wide:min-h-11 hover:text-accent">
                    <input
                      type="checkbox"
                      className="size-5 accent-accent"
                      checked={ticked.has(operation.id)}
                      onChange={(event) => toggle(column, event.target.checked)}
                    />
                    <MethodBadge method={operation.method} />
                    {operation.title}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[15px] leading-snug text-muted">
              Your ticks change this page only. The server reads its own list, from <code className="font-mono text-sm">mcp/operations.ts</code>.
            </p>
          </fieldset>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <a className="button-primary max-sm:px-5" href={DEPLOY}>
              Deploy your own
            </a>
            <a className="button-plain max-sm:px-5" href="#chosen">
              See the file
            </a>
          </div>
        </div>
      </section>
      <ChosenFile operations={operations} chosen={chosen} />
    </>
  );
}

function describeScene(chosen: ApiOperation[]): string {
  const titles = chosen.map(({ title }) => title.toLowerCase()).join(', ');
  return `A small harbor drawn from above. A hotel is your API, and each of its operations is a crate. A crane has brought ${titles ? `these to the MCP server: ${titles}` : 'none of them to the MCP server'}.`;
}

function Label({ at, isHidden, className, children }: { at: CSSProperties; isHidden?: boolean; className: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={at}
      className={`absolute px-2.5 py-1 text-xs leading-tight sm:px-3 sm:py-1.5 sm:text-[13px] whitespace-nowrap shadow-card transition-opacity wide:text-[15px] ${className.includes('rounded') ? '' : 'rounded-full'} ${isHidden ? 'opacity-0' : ''} ${className}`}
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
