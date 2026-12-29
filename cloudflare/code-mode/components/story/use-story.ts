'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { plotSpot, ROUTES, routeToPlot, SPOTS } from '@/art/farm';
import { answerOneByOne, answerWithScript, type Cost, type Run, type Step } from '@/lib/answer-both-ways';
import { connectFromBrowser, listTools, type Way } from '@/lib/mcp-client';
import { questions, type Question } from '@/lib/questions';

import { carry, clearTrails, fly, flyHome, ping, roundTrip, spark, Superseded, wait, type Spot, type Stage } from './motion';

export interface Telling {
  question: number;
  way: Way;
  phase: 'flying' | 'told' | 'failed';
  costs: Partial<Record<Way, Cost>>;
  /** The most tokens either way takes, which fills a bar. */
  most: number;
  /** What the model waits for, such as the tool the drone is at. */
  doing?: string;
  reply?: string;
  lit: string[];
  seen: string[];
}

/** The first trips are slow enough to follow. The others all go at one speed, so a field far away takes longer. */
const FIRST_TRIPS = [1_100, 800, 600, 460];
const SHORTEST_TRIP = 260;
const MILLISECONDS_PER_PIXEL = 0.86;
const BETWEEN_WAYS = 1_300;

const tripTime = (index: number, [toX, toY]: Spot) =>
  FIRST_TRIPS[index] ?? Math.max(SHORTEST_TRIP, Math.hypot(toX - SPOTS.chat[0], toY - SPOTS.chat[1]) * MILLISECONDS_PER_PIXEL);

async function run(way: Way, question: Question): Promise<Run> {
  const client = await connectFromBrowser(way);
  const asking = { client, tools: await listTools(client), question };
  return way === 'plain' ? answerOneByOne(asking) : answerWithScript(asking);
}

/** Asks a question both ways, then plays what happened. The calls, the answers and the counts are real. */
export function useStory(fieldIds: string[], scene: RefObject<SVGSVGElement | null>) {
  const [telling, setTelling] = useState<Telling>({ question: 0, way: 'plain', phase: 'flying', costs: {}, most: 1, lit: [], seen: [] });
  const latest = useRef(0);
  const plainSteps = useRef<Record<string, Step[]>>({});

  const placeOf = useCallback(
    ({ tool, input }: Step): { spot: Spot; route?: Spot[]; fieldId?: string } => {
      const field = fieldIds.indexOf(String(input.fieldId));
      if (field >= 0) return { spot: plotSpot(field), route: routeToPlot(field), fieldId: fieldIds[field] };
      if (tool === 'get_rain_forecast') return { spot: SPOTS.weather, route: ROUTES.weather };
      if (tool === 'get_water_tank') return { spot: SPOTS.tank, route: ROUTES.tank };
      return { spot: SPOTS.server };
    },
    [fieldIds],
  );

  const play = useCallback(
    async (index: number, ways: Way[]) => {
      const turn = ++latest.current;
      const question = questions[index]!;
      const stage: Stage = { scene: scene.current, isCurrent: () => latest.current === turn };
      const tell = (change: Partial<Telling> | ((before: Telling) => Partial<Telling>)) => {
        if (!stage.isCurrent()) throw new Superseded();
        setTelling((before) => ({ ...before, ...(typeof change === 'function' ? change(before) : change) }));
      };
      const count = (way: Way, cost: Cost) => tell(({ costs }) => ({ costs: { ...costs, [way]: cost } }));
      const see = (fieldId?: string) => fieldId && tell(({ seen }) => ({ seen: [...seen, fieldId] }));

      async function playOneByOne({ steps }: Run) {
        for (const [at, step] of steps.entries()) {
          const { spot, fieldId } = placeOf(step);
          tell({ doing: `${at + 1}. ${step.tool}` });
          await roundTrip(stage, [SPOTS.chat, spot], tripTime(at, spot), () => see(fieldId));
          count('plain', step.cost);
        }
      }

      async function playScript({ steps }: Run) {
        const [search, describe, execute] = steps as [Step, Step, Step];
        for (const [step, milliseconds] of [[search, 520], [describe, 360]] as const) {
          tell({ doing: step.tool });
          await fly(stage, SPOTS.chat, SPOTS.server, milliseconds);
          await ping(stage, SPOTS.server, 300);
          carry(stage, 'answer');
          await fly(stage, SPOTS.server, SPOTS.chat, milliseconds);
          carry(stage, 'nothing');
          count('code', step.cost);
        }

        tell({ doing: execute.tool });
        carry(stage, 'script');
        await fly(stage, SPOTS.chat, SPOTS.server, 560);
        carry(stage, 'nothing');
        const inside = plainSteps.current[question.id] ?? [];
        tell({ doing: `${inside.length} calls on the server` });
        await Promise.all(
          inside.map(async (step, at) => {
            await wait(stage, at * 75);
            const { route, fieldId } = placeOf(step);
            await (route ? spark(stage, route, 480) : ping(stage, SPOTS.server, 420));
            see(fieldId);
          }),
        );
        carry(stage, 'answer');
        await fly(stage, SPOTS.server, SPOTS.chat, 560);
        count('code', execute.cost);
      }

      try {
        tell(({ costs }) => ({ question: index, way: ways[0]!, phase: 'flying', costs: ways.length > 1 ? {} : costs, doing: undefined, reply: undefined, lit: [], seen: [] }));
        clearTrails(stage);
        carry(stage, 'nothing');
        const [runs] = await Promise.all([Promise.all(ways.map((way) => run(way, question))), flyHome(stage, SPOTS.chat)]);
        for (const [at, way] of ways.entries()) if (way === 'plain') plainSteps.current[question.id] = runs[at]!.steps;
        tell(({ most }) => ({ most: Math.max(ways.length > 1 ? 1 : most, ...runs.map(({ steps }) => steps.at(-1)!.cost.tokens)) }));

        for (const [at, way] of ways.entries()) {
          if (at > 0) await wait(stage, BETWEEN_WAYS);
          clearTrails(stage);
          tell({ way, phase: 'flying', doing: undefined, reply: undefined, lit: [], seen: [] });
          count(way, runs[at]!.start);
          await (way === 'plain' ? playOneByOne : playScript)(runs[at]!);
          carry(stage, 'nothing');
          tell({ phase: 'told', doing: undefined, ...question.tell(runs[at]!.answer as never) });
        }
      } catch (error) {
        if (error instanceof Superseded || !stage.isCurrent()) return;
        console.error(error);
        setTelling((before) => ({ ...before, phase: 'failed', doing: undefined, reply: 'No answer. Check that the server runs.' }));
      }
    },
    [scene, placeOf],
  );

  useEffect(() => {
    const start = setTimeout(() => latest.current === 0 && void play(0, ['plain', 'code']), 300);
    return () => clearTimeout(start);
  }, [play]);

  return { telling, ask: (index: number) => void play(index, ['plain', 'code']), replay: (way: Way) => void play(telling.question, [way]) };
}
