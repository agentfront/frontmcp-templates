'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { bake, type Baked } from '@/bakery/kitchen';
import { measured, type MeasuredChat } from '@/bakery/measured';
import { bakeDough, makeStep, NoAnswer, openRecipe } from '@/lib/kitchen';

import { BakeryScene } from './bakery-scene';
import { pause } from './motion';

export type Side = 'without' | 'with';

const without = measured.chats.find(({ withRecipe }) => !withRecipe)!;
/** Two real chats with the same question. The page sends their steps to the server again. */
export const CHATS: Record<Side, MeasuredChat> = {
  without,
  with: measured.chats.find(({ question, model, withRecipe }) => withRecipe && question === without.question && model === without.model)!,
};

export interface Told {
  side?: Side;
  isBaking: boolean;
  /** Each call in a few words, as it is answered. */
  calls: string[];
  says?: string;
  problem?: string;
  breads: Record<Side, Baked>;
  /** Which breads came out of the oven in this visit. */
  done: Side[];
}

const inWords = (step: MeasuredChat['steps'][number]) => {
  if (step.do === 'mix') return `${step.waterGrams} g of water`;
  if (step.do === 'fold') return step.times === 1 ? 'fold' : `fold ${step.times} times`;
  return `${step.place} ${step.minutes} min`;
};

export function useStory(drawing: RefObject<SVGSVGElement | null>) {
  const [told, setTold] = useState<Told>({
    isBaking: false,
    calls: [],
    breads: { without: bake(CHATS.without.steps, CHATS.without), with: bake(CHATS.with.steps, CHATS.with) },
    done: [],
  });
  const scene = useRef<BakeryScene>(undefined);
  const isGone = useRef(false);

  useEffect(() => {
    isGone.current = false;
    scene.current = new BakeryScene(drawing.current!);
    return () => void (isGone.current = true);
  }, [drawing]);

  const play = useCallback(async (side: Side) => {
    const chat = CHATS[side];
    const stage = scene.current!;
    const note = (words: string) => setTold((before) => ({ ...before, calls: [...before.calls, words] }));
    setTold((before) => ({ ...before, side, isBaking: true, calls: [], says: undefined, problem: undefined }));
    stage.clear();
    try {
      for (const opened of chat.opened) {
        const [recipe, ...page] = opened.split('/');
        await openRecipe(recipe!, page.join('/'));
        stage.openBook();
        note(`read ${page.at(-1)}`);
        await pause(700);
      }
      let dough: string | undefined;
      for (const step of chat.steps) {
        ({ dough } = (await makeStep(step, dough)).data);
        note(inWords(step));
        await stage.show(step);
        await pause(260);
        if (isGone.current) return;
      }
      await stage.heat(chat.dialCelsius);
      const { data } = await bakeDough(dough!, chat);
      note(`bake at ${chat.dialCelsius}, ${chat.minutes} min`);
      await pause(1100);
      stage.takeOut(data.baked);
      setTold((before) => ({ ...before, isBaking: false, says: data.summary, breads: { ...before.breads, [side]: data.baked }, done: [...new Set([...before.done, side])] }));
    } catch (error) {
      if (!(error instanceof NoAnswer)) console.error(error);
      setTold((before) => ({ ...before, isBaking: false, problem: error instanceof NoAnswer ? error.message : 'The server did not answer. Try again.' }));
    }
  }, []);

  return { told, play };
}
