'use client';

import { useEffect, useRef } from 'react';

import { Badge } from '../badge';
import { Bread } from '../bread';
import { DIALS, MINUTES, STATIONS } from './choices';
import { useBaking, type BakingOfVisitor, type Bread as Baked } from './use-baking';

/** The visitor is the model: four choices, first without the recipe, then with it. */
export function YouBake() {
  const baking = useBaking();
  const plates = useRef<HTMLDivElement>(null);
  const { done, dial, breads, calls, isBusy, problem, choose, bakeAt } = baking;

  return (
    <section id="bake" aria-labelledby="bake-title" className="page py-16 sm:py-24">
      <h2 id="bake-title" className="title">
        Now you are the model.
        <span className="block">Bake a croissant.</span>
      </h2>
      <p className="lead">Four choices, and it is in the oven. You know how croissants are made, but not this kitchen. Then open the recipe, and bake again.</p>
      {/* On a narrow screen the open recipe stands above the choices, and the breads below them */}
      <div className="mt-12 grid max-lg:gap-4 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:items-start">
        <div className="card relative z-10 p-4 max-lg:order-2 sm:p-6 lg:mt-10 lg:-mr-10">
          <ol className="grid gap-5">
            {STATIONS.map(({ title, tool, choices }, station) => (
              <Station
                key={title}
                number={station + 1}
                title={title}
                tool={tool}
                labels={choices.map(({ label }) => label)}
                chosen={done[station]?.choice}
                says={done[station]?.summary}
                isLocked={isBusy || station > done.length}
                onChoose={(choice) => void choose(station, choice)}
              />
            ))}
            <Station
              number={STATIONS.length + 1}
              title={`${MINUTES} minutes in the oven. How hot?`}
              tool="bake"
              labels={DIALS.map(({ label }) => label)}
              chosen={dial}
              isLocked={isBusy || done.length < STATIONS.length}
              onChoose={(choice) => {
                plates.current?.scrollIntoView({ block: 'nearest' });
                void bakeAt(choice);
              }}
            />
          </ol>
          <p className="mt-5 border-t border-line pt-4 text-[15px] text-muted" role={problem ? 'alert' : 'status'}>
            {problem ? <span className="text-danger">{problem}</span> : calls === 0 ? 'Every press is a real call to this server.' : `${calls} ${calls === 1 ? 'call' : 'calls'} to this server so far.`}
          </p>
        </div>
        <div className="min-w-0 max-lg:contents lg:glow-panel lg:py-10 lg:pr-10 lg:pl-20">
          <div ref={plates} className="grid gap-3 max-lg:order-3 sm:grid-cols-2 sm:gap-4">
            <Plate title="Without the recipe" bread={breads.find(({ hadRecipe }) => !hadRecipe)} id="you-without" />
            <Plate title="With the recipe" bread={breads.find(({ hadRecipe }) => hadRecipe)} id="you-with" />
          </div>
          <Recipe baking={baking} />
        </div>
      </div>
    </section>
  );
}

interface StationProps {
  number: number;
  title: string;
  tool: string;
  labels: string[];
  chosen?: number;
  says?: string;
  isLocked: boolean;
  onChoose: (choice: number) => void;
}

/** One question. The server's answer stands below it. */
function Station({ number, title, tool, labels, chosen, says, isLocked, onChoose }: StationProps) {
  const id = `station-${number}`;
  return (
    <li>
      <p id={id} className="font-semibold">
        {number}. {title}
      </p>
      <p className="font-mono text-[13px] text-muted">{tool}</p>
      <div role="group" aria-labelledby={id} className="mt-2 flex flex-wrap gap-2">
        {labels.map((label, choice) => (
          <button
            key={label}
            type="button"
            aria-pressed={choice === chosen}
            aria-disabled={isLocked}
            className="min-h-11 rounded-full border border-line-strong px-4 text-left text-[15px] font-semibold hover:border-accent aria-disabled:opacity-50 aria-disabled:hover:border-line-strong aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong"
            onClick={() => !isLocked && onChoose(choice)}
          >
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-1.5 min-h-5 text-[15px] leading-snug text-ink-2">
        {says}
      </p>
    </li>
  );
}

function Plate({ title, bread, id }: { title: string; bread?: Baked; id: string }) {
  const isGood = bread?.baked.crust === 'golden' && bread.baked.butterLost === 0 && bread.baked.height > 0.85;
  return (
    <figure className="card grid content-start p-4">
      <figcaption className="flex min-h-7 items-center justify-between gap-2 font-semibold">
        {title}
        {isGood && <Badge kind="good">Golden</Badge>}
      </figcaption>
      <div className="plate mt-3">{bread ? <Bread key={bread.summary} baked={bread.baked} id={id} className="appear" /> : <p className="text-[15px] text-muted">Nothing baked yet</p>}</div>
      <p role="status" className="mt-3 min-h-10 text-[15px] leading-snug text-ink-2">
        {bread?.summary}
      </p>
    </figure>
  );
}

function Recipe({ baking: { recipe, breads, isBusy, readRecipe } }: { baking: BakingOfVisitor }) {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (recipe) page.current?.scrollIntoView({ block: 'nearest' });
  }, [recipe]);

  if (recipe) {
    return (
      <div ref={page} className="paper-page appear scroll-mt-4 max-lg:order-1 lg:mt-4">
        <p className="mb-3 font-mono text-[13px] font-semibold">skills/bake-croissants/SKILL.md</p>
        <pre tabIndex={0} aria-label="The recipe" className="font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
          {recipe}
        </pre>
      </div>
    );
  }
  return (
    <div className="card flex flex-wrap max-lg:order-4 lg:mt-4 items-center gap-4 p-4 sm:p-5">
      <p className="min-w-0 flex-1 basis-60 text-pretty">{breads.length > 0 ? 'That is what a model without the recipe has to work with. Now read how this bakery does it.' : 'The recipe is still closed. Bake once without it.'}</p>
      <button type="button" className={breads.length > 0 ? 'button-primary' : 'button-plain'} disabled={isBusy} onClick={() => void readRecipe()}>
        Open the recipe
      </button>
    </div>
  );
}
