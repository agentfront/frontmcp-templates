'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import type { Letter } from '@/lib/harbour-view';
import { sendForgery } from '@/lib/letters';
import { clearMyHarbour, openMyHarbour, readMyHarbour, useMyHarbour } from '@/lib/my-harbour';
import { follow, isIn, letIn, letterAbout } from '@/lib/page-app';

import { HarbourScene, type Captain } from './harbour-scene';
import { prefersStillness, Superseded } from './motion';

export type Asked = 'Aurora' | 'Marigold';

export interface Telling {
  /** What the visitor can do next. Nothing while the harbour is busy. */
  next?: Captain | 'again';
  /** Who is on the way right now. */
  sailing?: Captain;
  chat: 'awake' | 'asleep';
  /** The server took the question about the Aurora. */
  isFollowing: boolean;
  /** The chat told the news about the Aurora already. */
  hasSpoken: boolean;
  /** The letter the chat speaks about. */
  letter?: Letter;
  /** What the app answered to the pirates. */
  refusal?: number;
  /** What happened, in one sentence, when the chat has nothing to say about it. */
  note?: string;
  problem?: string;
}

const START: Telling = { chat: 'awake', isFollowing: false, hasSpoken: false };
const READ = 2_400;
const SHORT = 700;

const pause = (milliseconds: number) => (prefersStillness() ? Promise.resolve() : new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

/** What the page has to say about a ship nobody asked about, by the server's own count. */
function describeSilence(ship: string): string {
  const letters = readMyHarbour().view?.arrivals.find((arrival) => arrival.ship === ship)?.letters ?? 0;
  if (letters === 0) return `The ${ship} is in. Nobody asked about her, so the server sent 0 letters, and the chat sleeps on.`;
  return `The ${ship} is in. This chat did not ask about her, so it sleeps on. The server sent ${letters} to another app of yours.`;
}

/** Plays the harbour: every step on the screen is a real request, and its real answer decides what happens. */
export function useStory(drawing: RefObject<SVGSVGElement | null>) {
  const [telling, setTelling] = useState<Telling>(START);
  const harbour = useRef<HarbourScene>(undefined);
  const latest = useRef(0);

  /** Starts a new part of the story. An older one that still runs says nothing any more. */
  const begin = useCallback(() => {
    const turn = ++latest.current;
    const check = () => {
      if (latest.current !== turn) throw new Superseded();
    };
    return {
      check,
      tell: (change: Partial<Telling>) => {
        check();
        setTelling((before) => ({ ...before, ...change }));
      },
      wait: (milliseconds: number) => pause(milliseconds).then(check),
      /** Says what went wrong, and offers the same step again. */
      fail: (error: unknown, next?: Telling['next']) => {
        if (error instanceof Superseded || latest.current !== turn) return;
        console.error(error);
        const problem = error instanceof Error && !(error instanceof TypeError) ? error.message : 'The server did not answer. Try again.';
        setTelling((before) => ({ ...before, sailing: undefined, problem, next }));
      },
    };
  }, []);

  /** The chat asks once, and goes to sleep. */
  const askOnce = useCallback(async () => {
    const { tell, wait, fail } = begin();
    try {
      setTelling(START);
      void harbour.current?.ship('Aurora').sailToWaitingPlace(true);
      await wait(SHORT);
      await follow('Aurora');
      harbour.current?.ring();
      tell({ isFollowing: true });
      await wait(READ);
      tell({ chat: 'asleep', next: 'Aurora' });
    } catch (error) {
      fail(error, 'again');
    }
  }, [begin]);

  const letShipIn = async (ship: Asked) => {
    const { check, tell, wait, fail } = begin();
    const scene = harbour.current!;
    const vessel = scene.ship(ship);
    scene.begin();
    try {
      tell({ sailing: ship, next: undefined, problem: undefined, note: undefined, refusal: undefined, letter: undefined, chat: 'asleep' });
      const [letter] = await Promise.all([letIn(ship), vessel.sailIn()]);
      check();
      const isLit = scene.flash(Boolean(letter));
      if (letter) {
        await wait(SHORT);
        await scene.bringLetter();
        tell({ letter, hasSpoken: true, chat: 'awake', sailing: undefined });
      } else {
        await isLit;
        tell({ note: describeSilence(ship), sailing: undefined });
      }
      if (ship === 'Aurora') void (isIn('Marigold') ? scene.ship('Marigold').sailIn() : scene.ship('Marigold').sailToWaitingPlace());
      await wait(letter ? READ : SHORT);
      tell({ next: ship === 'Aurora' && !isIn('Marigold') ? 'Marigold' : 'Pirates' });
    } catch (error) {
      if (!(error instanceof Superseded) && !isIn(ship)) void vessel.sailToWaitingPlace();
      fail(error, ship);
    }
  };

  const letPiratesTry = async () => {
    const { check, tell, wait, fail } = begin();
    const scene = harbour.current!;
    const boat = scene.ship('Pirates');
    scene.begin();
    try {
      tell({ sailing: 'Pirates', next: undefined, problem: undefined, note: undefined, refusal: undefined, letter: undefined, chat: 'asleep' });
      await boat.sailIn();
      check();
      const sent = sendForgery({ ship: 'Aurora', cargo: 'nothing any more', pier: 13 });
      await scene.bringForgery(sent.then(({ status }) => (status === 401 ? '401: wrong seal' : `answered ${status}`)));
      const { status } = await sent;
      tell({ refusal: status, sailing: undefined });
      await wait(READ);
      tell({ next: 'again' });
    } catch (error) {
      if (!(error instanceof Superseded)) void boat.vanish();
      fail(error, 'Pirates');
    }
  };

  const startAgain = async () => {
    const { check, fail } = begin();
    const scene = harbour.current!;
    try {
      setTelling(START);
      scene.begin();
      void scene.ship('Marigold').sailAway();
      void scene.ship('Pirates').vanish();
      await clearMyHarbour();
      check();
      await askOnce();
    } catch (error) {
      fail(error, 'again');
    }
  };

  /** A first visit starts with the question. A later one goes on where the harbour is now. */
  const start = useCallback(async () => {
    const { check, tell, fail } = begin();
    try {
      const view = await openMyHarbour();
      check();
      if (view.needs || view.missing) return;
      if (!isIn('Aurora')) return await askOnce();
      const scene = harbour.current!;
      scene.ship('Aurora').startAtPier();
      if (isIn('Marigold')) scene.ship('Marigold').startAtPier();
      else void scene.ship('Marigold').sailToWaitingPlace();
      await follow('Aurora');
      const letter = letterAbout('Aurora');
      tell({ isFollowing: true, letter, hasSpoken: Boolean(letter), chat: letter ? 'awake' : 'asleep', next: isIn('Marigold') ? 'Pirates' : 'Marigold' });
    } catch (error) {
      fail(error, 'again');
    }
  }, [askOnce, begin]);

  useEffect(() => {
    const scene = new HarbourScene(drawing.current!);
    harbour.current = scene;
    const timer = setTimeout(() => void start(), 300);
    return () => {
      clearTimeout(timer);
      latest.current++;
      scene.stop();
    };
  }, [drawing, start]);

  const act = (step: Captain | 'again') => void (step === 'again' ? startAgain() : step === 'Pirates' ? letPiratesTry() : letShipIn(step));

  // The rest of the page can let the ships in and out too, and so can another tab
  const { view } = useMyHarbour();
  const { next, problem } = telling;
  useEffect(() => {
    if (!view || view.missing || !next) return;
    if (next === 'Aurora' || next === 'Marigold') {
      if (isIn(next)) return act(next);
    }
    if (next !== 'Aurora' && !problem && !isIn('Aurora')) act('again');
  }, [view, next, problem]);

  return { telling, act };
}
