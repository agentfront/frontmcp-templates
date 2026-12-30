'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { callTool, dataOf, resultOf } from '@/lib/call-tool';
import { textOf, type ToolCall, type ToolInfo } from '@/lib/tool-info';
import type { ModelContext } from '@/lib/widget-host';
import type { HeldSeats, SeatMap } from '@/theater/seat-map';
import type { ShowId } from '@/theater/shows';

import { pause, Superseded } from './motion';
import { TheaterScene } from './theater-scene';

export const DAYS: Record<ShowId, string> = { tempest: 'Friday', dream: 'Saturday', hamlet: 'Sunday' };
const NEARER = 'Can we sit closer to the aisle?';

/** Asked, answered as text, answered as a page, touched, held. */
export type Step = 'asking' | 'text' | 'page' | 'picked' | 'held';

export interface Telling {
  showId: ShowId;
  says: string;
  step: Step;
  /** The call of `show_seats`, once the server answered. */
  call?: ToolCall;
  milliseconds?: number;
  context?: ModelContext;
  problem?: string;
}

const READ = 2_200;

const pickedIn = (context?: ModelContext) => (context?.data?.picked as string[] | undefined) ?? [];

/** Plays the theater: every step on the screen is a real request, and its real answer decides what happens. */
export function useStory(drawing: RefObject<SVGSVGElement | null>, seatTool: ToolInfo) {
  const [telling, setTelling] = useState<Telling>({ showId: 'tempest', says: ask('tempest'), step: 'asking' });
  const scene = useRef<TheaterScene>(undefined);
  const latest = useRef(0);

  const play = useCallback(
    async (showId: ShowId, says: string, wish: { people?: number; mark?: string } = {}) => {
      const turn = ++latest.current;
      const check = () => {
        if (latest.current !== turn) throw new Superseded();
      };
      const theater = scene.current!;
      theater.closeCurtain();
      setTelling({ showId, says, step: 'asking' });
      const [{ call, milliseconds }] = await Promise.all([callTool(seatTool, { showId, ...wish }), theater.ask()]);
      check();
      const map = dataOf<SeatMap>(call);
      if (!map) throw new Error(call.errorText ?? textOf(resultOf(call)));

      theater.showAsText(map);
      setTelling({ showId, says, step: 'text', call, milliseconds });
      await pause(READ);
      check();
      await theater.answer();
      check();
      theater.openCurtain();
      setTelling((before) => ({ ...before, step: 'page' }));
    },
    [seatTool],
  );

  /** Says what went wrong, unless something newer has begun. */
  const run = useCallback((part: Promise<void>) => {
    part.catch((error: unknown) => {
      if (error instanceof Superseded) return;
      console.error(error);
      setTelling((before) => ({ ...before, problem: (error as Error).message }));
    });
  }, []);

  useEffect(() => {
    scene.current = new TheaterScene(drawing.current!);
    const timer = setTimeout(() => run(play('tempest', ask('tempest'))), 400);
    return () => {
      clearTimeout(timer);
      latest.current++;
    };
  }, [drawing, play, run]);

  function onModelContext(context: ModelContext) {
    const isHeld = context.data?.held === true;
    const picked = pickedIn(context);
    scene.current?.light(picked);
    scene.current?.hold(isHeld ? picked : []);
    setTelling((before) => ({ ...before, context, step: isHeld ? 'held' : picked.length > 0 ? 'picked' : 'page' }));
  }

  function onToolCall(name: string, _input: Record<string, unknown>, result: CallToolResult) {
    const news = result.structuredContent as HeldSeats | undefined;
    if (news?.rows) scene.current?.seat(news);
    if (name === 'hold_seats' && news?.hold) void scene.current?.sendTicket();
  }

  return {
    telling,
    onModelContext,
    onToolCall,
    chooseShow: (showId: ShowId) => run(play(showId, ask(showId))),
    sitNearer: () => run(play(telling.showId, NEARER, { people: Math.max(1, pickedIn(telling.context).length), mark: 'aisle' })),
    nearer: NEARER,
  };
}

const ask = (showId: ShowId) => `Which seats are free on ${DAYS[showId]}?`;
