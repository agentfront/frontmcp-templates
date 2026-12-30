'use client';

import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';

import { products } from '@/art/objects';
import { artCss } from '@/art/styles';
import { DEPLOY } from '@/lib/site';
import { ORDER_STEPS, type Order } from '@/mcp/orders';

import { ANSWER_ARCS, LABELS, TOWN, town, townBaseCss, townCss } from './town';
import { useStory, type Answer } from './use-story';

interface TownStoryProps {
  /** The orders a visitor can ask about. */
  orders: Order[];
  /** The server's answer about the first one, so the page is complete before any script runs. */
  first: Answer;
}

/** The start of the page: a question, the server's real answer, and the parcel in the town that moves with it. */
export function TownStory({ orders, first }: TownStoryProps) {
  const scene = useRef<SVGSVGElement>(null);

  const travel = useCallback((way: 'question' | 'answer', step: number) => fly(scene.current, way, step), []);
  const { id, answer, phase, step, milliseconds, ask } = useStory(first, travel);
  const drawing = useMemo(() => ({ __html: town() }), []);
  const isTold = phase === 'told';
  const isWaiting = phase === 'asking' || phase === 'looking';

  useEffect(() => {
    scene.current?.querySelector('.answer-arc')?.setAttribute('d', ANSWER_ARCS[step]!);
  }, [step]);

  return (
    <section className="story border-b border-line">
      <style>{artCss + townBaseCss + townCss}</style>
      <div className="page pt-9 wide:pt-14">
        <h1 className="text-[clamp(2.7rem,6.2vw,4.6rem)] leading-[1.04] font-bold tracking-[-0.038em]">
          Where’s my order?
          <span aria-live="polite" className={`flex h-[1.04em] items-center ${isTold && answer.late ? 'text-danger' : 'text-accent'}`}>
            {phase === 'failed' ? 'No answer.' : isTold ? `${answer.summary}.` : <Dots />}
          </span>
        </h1>
        <p className="mt-5 max-w-[21.5rem] text-[1.1rem] leading-relaxed text-ink-2 min-[1360px]:max-w-[23.5rem]">
            {phase === 'failed'
              ? 'The MCP server did not answer. Check that it runs, then ask again.'
              : 'This page just asked an MCP server. Its tool looked up the order, and the answer moved the parcel.'}
        </p>
      </div>

      <div className="town-frame" role="img" aria-label={`A small town drawn from above. ${describeScene(answer)}`}>
        <div className="town-canvas">
          <svg
            ref={scene}
            className="art town"
            data-at={step}
            data-phase={phase}
            viewBox={`0 0 ${TOWN.width} ${TOWN.height}`}
            data-waiting={isWaiting}
            dangerouslySetInnerHTML={drawing}
          />
          <Label at={LABELS.question} className="rounded-2xl rounded-br-sm bg-accent text-on-accent max-wide:-translate-x-[18%]">
            Where is order {id}?
          </Label>
          <Label at={LABELS.tool} isLit={phase === 'looking'} className="border border-line-strong bg-surface font-mono">
            track_order
            {milliseconds !== undefined && phase !== 'asking' && (
              <span className="ml-2 text-accent">{Math.max(1, Math.round(milliseconds))} ms</span>
            )}
          </Label>
          <Label at={LABELS.pins[step]!} isHidden={isWaiting} className="town-pin border border-line-strong bg-surface font-semibold">
            {ORDER_STEPS[step]}
          </Label>
        </div>
      </div>

      <div className="page story-picker">
        <div className="max-w-[23.5rem] wide:max-w-[21.5rem] min-[1360px]:max-w-[23.5rem]">
          <fieldset>
            <legend className="mb-2.5 font-semibold">Ask about another order</legend>
            <div className="grid grid-cols-3 gap-2.5">
              {orders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  aria-pressed={order.id === id}
                  className="rounded-xl border border-line-strong bg-surface px-2 pt-2 pb-2.5 text-center text-sm leading-tight font-medium transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
                  onClick={() => ask(order.id)}
                >
                  <svg viewBox="-50 -62 100 92" className="art mx-auto mb-1 h-16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: products[order.picture ?? 'throw']() }} />
                  {order.item}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <a className="button-primary max-sm:px-5" href={DEPLOY}>
            Deploy your own
          </a>
          <a className="button-plain max-sm:px-5" href="#tools">
            Call every tool
          </a>
        </div>
      </div>
    </section>
  );
}

function describeScene({ step, item, customer, summary }: Answer): string {
  const place = { Ordered: 'in the shop', Packed: 'at the warehouse', Shipped: 'on a truck on the road', Delivered: 'at the front door' }[step];
  return `The parcel with the ${item.toLowerCase()} for ${customer} is ${place}. ${summary}.`;
}

function Label({ at, isLit, isHidden, className, children }: { at: CSSProperties; isLit?: boolean; isHidden?: boolean; className: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={at}
      className={`absolute -translate-x-1/2 -translate-y-full px-3 py-1.5 text-[13px] leading-tight whitespace-nowrap shadow-card transition-shadow wide:text-[15px] ${className.includes('rounded') ? '' : 'rounded-full'} ${isLit ? 'ring-3 ring-accent' : ''} ${isHidden ? 'opacity-0' : ''} ${className}`}
    >
      {children}
    </span>
  );
}

function Dots() {
  return (
    <>
      <span className="sr-only">Asking the server</span>
      <span aria-hidden="true" className="thinking">
        <i />
        <i />
        <i />
      </span>
    </>
  );
}

const FLIGHT = 720;

/** Sends a dot along one of the dotted arcs. The way of the answer ends at the parcel. */
function fly(scene: SVGSVGElement | null, way: 'question' | 'answer', step: number): Promise<void> {
  const arc = scene?.querySelector<SVGPathElement>(`.${way}-arc`);
  const dot = scene?.querySelector<SVGGElement>(way === 'question' ? '.ask' : '.reply');
  if (way === 'answer') arc?.setAttribute('d', ANSWER_ARCS[step]!);
  if (!arc || !dot || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

  const length = arc.getTotalLength();
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const move = (now: number) => {
      const share = Math.min(1, Math.max(0, (now - startedAt) / FLIGHT));
      const eased = share * share * (3 - 2 * share);
      const { x, y } = arc.getPointAtLength(length * eased);
      dot.setAttribute('transform', `translate(${x} ${y})`);
      dot.style.opacity = share < 1 ? '1' : '0';
      if (share < 1) requestAnimationFrame(move);
      else resolve();
    };
    requestAnimationFrame(move);
  });
}
