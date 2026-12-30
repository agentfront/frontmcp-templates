'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { demoPeople } from '@/house/demo-people';
import type { Holder } from '@/lib/house-view';
import type { Exchange } from '@/lib/mcp-request';
import { askWithoutKey, choose, openMyHouse, signInAs, visit, type Visit } from '@/lib/my-house';

import { HouseScene } from './house-scene';
import { pause, Superseded } from './motion';

export type Asker = Holder | 'stranger';

export interface Telling {
  /** Who is at the door or in the house now. */
  who?: Asker;
  step: 'waiting' | 'coming' | 'asking' | 'answered' | 'refused';
  /** What the server answered, once it did. */
  visit?: Visit;
  refusal?: Exchange;
  /** The film goes on by itself, from one person to the next. */
  isPlaying: boolean;
  problem?: string;
}

const START: Telling = { step: 'waiting', isPlaying: false };
const READ = 2_600;

const FILM: Holder[] = demoPeople.map(({ id }) => id);

/** Plays the house: every step on the screen is a real request, and its real answer decides what happens. */
export function useStory(drawing: RefObject<SVGSVGElement | null>) {
  const [telling, setTelling] = useState<Telling>(START);
  const house = useRef<HouseScene>(undefined);
  const latest = useRef(0);
  const isFilmOver = useRef(true);

  /** Starts a new part of the story. An older one that still runs says nothing any more. */
  const begin = useCallback((who: Asker, isPlaying: boolean) => {
    const turn = ++latest.current;
    const check = () => {
      if (latest.current !== turn) throw new Superseded();
    };
    house.current!.empty(who);
    setTelling({ who, step: 'coming', isPlaying });
    return {
      check,
      tell: (next: Partial<Telling>) => {
        check();
        setTelling((before) => ({ ...before, ...next }));
      },
      wait: (milliseconds: number) => pause(milliseconds).then(check),
    };
  }, []);

  /** Somebody comes to the door, signs in, goes home, and asks about the mail. */
  const letIn = useCallback(
    async (holder: Holder, isPlaying = false) => {
      const { check, tell, wait } = begin(holder, isPlaying);
      const scene = house.current!;
      const signingIn = holder === 'me' ? undefined : signInAs(holder);
      const [signedIn] = await Promise.all([signingIn, scene.goToDoor(holder)]);
      check();
      scene.ring(signedIn?.person.apartment);
      choose(holder);
      const [answer] = await Promise.all([visit(holder, signedIn?.took), pause(300)]);
      check();
      const { apartment } = answer.person;
      await scene.letIn(holder, apartment);
      tell({ step: 'asking' });
      await wait(260);
      if (apartment && answer.mail) await scene.bringMail(holder, apartment, answer.mail.letters.length);
      tell({ step: 'answered', visit: answer });
      if (answer.full) {
        await wait(300);
        scene.showCaretaker(answer.full.full);
      }
    },
    [begin],
  );

  const refuseStranger = useCallback(async () => {
    const { check, tell } = begin('stranger', false);
    const scene = house.current!;
    const [refusal] = await Promise.all([askWithoutKey(), scene.goToDoor('stranger')]);
    check();
    tell({ step: 'refused', refusal });
    await scene.refuse('stranger');
  }, [begin]);

  const play = useCallback(async () => {
    isFilmOver.current = false;
    for (const person of FILM) {
      const isLast = person === FILM.at(-1);
      await letIn(person, !isLast);
      const turn = latest.current;
      if (!isLast) await pause(READ);
      if (latest.current !== turn || isFilmOver.current) throw new Superseded();
    }
  }, [letIn]);

  /** Says what went wrong, unless something newer has begun. */
  const run = useCallback((part: () => Promise<void>) => {
    part().catch((error: unknown) => {
      if (error instanceof Superseded) return;
      console.error(error);
      setTelling((before) => ({ ...before, step: 'waiting', isPlaying: false, problem: (error as Error).message }));
    });
  }, []);

  useEffect(() => {
    const scene = drawing.current!;
    let isGone = false;
    const timer = setTimeout(() => {
      run(async () => {
        const { mode, missing, people } = await openMyHouse();
        if (isGone) return;
        house.current = new HouseScene(scene, mode === 'demo' ? FILM : people.length > 0 ? ['me'] : []);
        if (missing) return;
        if (mode === 'demo') await play();
        else if (people.length > 0) await letIn('me');
      });
    }, 300);
    return () => {
      isGone = true;
      clearTimeout(timer);
      latest.current++;
      house.current?.stop();
      house.current = undefined;
    };
  }, [drawing, letIn, play, run]);

  /** The film stops after the person who is in the house now. */
  const stop = () => {
    isFilmOver.current = true;
    setTelling((before) => ({ ...before, isPlaying: false }));
  };

  return {
    telling,
    ask: (who: Asker) => run(() => (who === 'stranger' ? refuseStranger() : letIn(who))),
    play: () => run(play),
    stop,
  };
}
