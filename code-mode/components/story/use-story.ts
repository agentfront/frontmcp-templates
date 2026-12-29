'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { plotSpot, SPOTS } from '@/art/farm';
import { answerOneByOne, answerWithScript, type Cost } from '@/lib/answer-both-ways';
import { connectFromBrowser, listTools, type Way } from '@/lib/mcp-client';
import { questions } from '@/lib/questions';

import { clearTrails, fly, prefersStillness, type Spot } from './motion';

export interface Telling {
  question: number;
  way: Way;
  phase: 'flying' | 'told' | 'failed';
  costs: Partial<Record<Way, Cost>>;
  /** The tool the drone is at. */
  tool?: string;
  reply?: string;
  lit: string[];
  seen: string[];
}

class Superseded extends Error {}

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, prefersStillness() ? 0 : milliseconds));

const SLOW_CALLS = 2;
const HOP = { slow: 400, fast: 95, search: 330 };
const ROUND = 2_600;

const PLACES: Record<string, Spot> = { get_rain_forecast: SPOTS.weather, get_water_tank: SPOTS.tank };

/** Plays a question both ways. The calls, the answers and the counts are real; only the drone is a drawing. */
export function useStory(fieldIds: string[], scene: RefObject<SVGSVGElement | null>) {
  const [telling, setTelling] = useState<Telling>({ question: 0, way: 'plain', phase: 'flying', costs: {}, lit: [], seen: [] });
  const latest = useRef(0);
  const visits = useRef<Record<string, { spot: Spot; fieldId?: string }[]>>({});

  const spotOf = useCallback(
    (tool: string, input: Record<string, unknown>) => {
      const field = fieldIds.indexOf(String(input.fieldId));
      return { spot: field >= 0 ? plotSpot(field) : (PLACES[tool] ?? SPOTS.server), fieldId: fieldIds[field] };
    },
    [fieldIds],
  );

  const play = useCallback(
    async (index: number, ways: Way[]) => {
      const turn = ++latest.current;
      const question = questions[index]!;
      const check = () => {
        if (latest.current !== turn) throw new Superseded();
      };
      const tell = (change: Partial<Telling>) => {
        check();
        setTelling((before) => ({ ...before, ...change }));
      };
      const count = (way: Way) => (cost: Cost) => {
        check();
        setTelling((before) => ({ ...before, costs: { ...before.costs, [way]: cost } }));
      };

      async function playOneByOne() {
        const places: { spot: Spot; fieldId?: string }[] = [];
        const client = await connectFromBrowser('plain');
        const tools = await listTools(client);
        const { answer } = await answerOneByOne({
          client,
          tools,
          question,
          onAnswer: count('plain'),
          onCall: async (tool, input, cost) => {
            count('plain')(cost);
            const place = spotOf(tool, input);
            const milliseconds = places.length < SLOW_CALLS ? HOP.slow : HOP.fast;
            places.push(place);
            tell({ tool });
            await fly(scene.current, { spots: [SPOTS.chat, place.spot], milliseconds });
            if (place.fieldId) setTelling((before) => ({ ...before, seen: [...before.seen, place.fieldId!] }));
            await fly(scene.current, { spots: [place.spot, SPOTS.chat], milliseconds });
          },
        });
        visits.current[question.id] = places;
        return answer;
      }

      async function playScript() {
        const client = await connectFromBrowser('code');
        const tools = await listTools(client);
        const { answer } = await answerWithScript({
          client,
          tools,
          question,
          onAnswer: count('code'),
          onCall: async (tool, _, cost) => {
            count('code')(cost);
            tell({ tool });
            await fly(scene.current, { spots: [SPOTS.chat, SPOTS.server], milliseconds: HOP.search, isScript: true });
            if (tool !== 'codecall.execute') await fly(scene.current, { spots: [SPOTS.server, SPOTS.chat], milliseconds: HOP.search, isScript: true });
          },
        });
        const places = visits.current[question.id] ?? [];
        const spots = [SPOTS.server, ...places.map(({ spot }) => spot).filter((spot, at, all) => spot !== all[at - 1]), SPOTS.server];
        await fly(scene.current, {
          spots,
          milliseconds: Math.min(ROUND, spots.length * 260),
          isScript: true,
          onMove: (share) => {
            const seen = places.slice(0, Math.ceil(share * places.length)).flatMap(({ fieldId }) => fieldId ?? []);
            if (latest.current === turn) setTelling((before) => (before.seen.length === seen.length ? before : { ...before, seen }));
          },
        });
        await fly(scene.current, { spots: [SPOTS.server, SPOTS.chat], milliseconds: HOP.slow, isScript: true });
        return answer;
      }

      try {
        setTelling(({ costs }) => ({ question: index, way: ways[0]!, phase: 'flying', costs: ways.length > 1 ? {} : costs, lit: [], seen: [] }));
        for (const [turnOfWay, way] of ways.entries()) {
          if (turnOfWay > 0) await pause(1_500);
          tell({ way, phase: 'flying', tool: undefined, reply: undefined, lit: [], seen: [] });
          clearTrails(scene.current);
          const answer = way === 'plain' ? await playOneByOne() : await playScript();
          tell({ phase: 'told', tool: undefined, ...question.tell(answer as never) });
        }
      } catch (error) {
        if (error instanceof Superseded) return;
        console.error(error);
        setTelling((before) => ({ ...before, phase: 'failed', tool: undefined, reply: 'No answer. Check that the server runs.' }));
      }
    },
    [scene, spotOf],
  );

  useEffect(() => {
    const start = setTimeout(() => latest.current === 0 && void play(0, ['plain', 'code']), 500);
    return () => clearTimeout(start);
  }, [play]);

  return { telling, ask: (index: number) => void play(index, ['plain', 'code']), replay: (way: Way) => void play(telling.question, [way]) };
}
