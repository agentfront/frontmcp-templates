'use client';

import { useRef, useState } from 'react';

import type { Baked } from '@/bakery/kitchen';
import { bakeDough, makeStep, NoAnswer, openRecipe } from '@/lib/kitchen';

import { DIALS, MINUTES, STATIONS } from './choices';

interface Done {
  choice: number;
  dough: string;
  summary: string;
}

export interface Bread {
  baked: Baked;
  summary: string;
  hadRecipe: boolean;
}

const OVEN = STATIONS.length;

/** What the visitor did so far. The dough is in the answers, so going back is baking on with an older dough. */
export function useBaking() {
  const [done, setDone] = useState<Done[]>([]);
  const [dial, setDial] = useState<number>();
  const [breads, setBreads] = useState<Bread[]>([]);
  const [recipe, setRecipe] = useState<string>();
  const [calls, setCalls] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const isWorking = useRef(false);

  async function work(task: () => Promise<void>) {
    if (isWorking.current) return;
    isWorking.current = true;
    setIsBusy(true);
    setProblem(undefined);
    try {
      await task();
    } catch (error) {
      setProblem(error instanceof NoAnswer ? error.message : 'The server did not answer. Try again.');
    }
    isWorking.current = false;
    setIsBusy(false);
  }

  const count = () => setCalls((before) => before + 1);

  const choose = (station: number, choice: number) =>
    work(async () => {
      setDone((before) => before.slice(0, station));
      setDial(undefined);
      let answer = { dough: done[station - 1]?.dough, summary: '' };
      for (const step of STATIONS[station]!.choices[choice]!.value) {
        answer = (await makeStep(step, answer.dough)).data;
        count();
      }
      setDone((before) => [...before.slice(0, station), { choice, dough: answer.dough!, summary: answer.summary }]);
    });

  const bakeAt = (choice: number) =>
    work(async () => {
      const { data } = await bakeDough(done[OVEN - 1]!.dough, { dialCelsius: DIALS[choice]!.value, minutes: MINUTES });
      count();
      setDial(choice);
      const bread = { ...data, hadRecipe: recipe !== undefined };
      setBreads((before) => [...before.filter(({ hadRecipe }) => hadRecipe !== bread.hadRecipe), bread]);
    });

  /** Opens the recipe, and starts with an empty table. */
  const readRecipe = () =>
    work(async () => {
      const { data } = await openRecipe('bake-croissants', 'SKILL.md');
      count();
      setRecipe(data.text);
      setDone([]);
      setDial(undefined);
    });

  return { done, dial, breads, recipe, calls, isBusy, problem, choose, bakeAt, readRecipe };
}

export type BakingOfVisitor = ReturnType<typeof useBaking>;
