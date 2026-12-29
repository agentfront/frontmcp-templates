'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import type { ApiOperation } from '@/lib/api-operations';
import { connectFromBrowser } from '@/lib/mcp-client';

import { conversations } from './conversations';
import { carry, fly, prefersStillness } from './motion';

export type Phase = 'asking' | 'looking' | 'told' | 'failed';

interface Telling {
  /** The operation the question is about, by its column in the drawing. */
  index: number;
  phase: Phase;
  reply?: string;
  lit: string[];
  milliseconds?: number;
}

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, prefersStillness() ? 0 : milliseconds));

const NO_TOOL = 'I have no tool for that.';
const LOCKED = 'This demo keeps that one locked. Yours could do it.';
const NO_ANSWER = 'The API did not answer. Check that it runs.';

/** Plays a question for an operation. With its tool on this server, the call and the answer are real. */
export function useStory(operations: ApiOperation[], scene: RefObject<SVGSVGElement | null>) {
  const [ticked, setTicked] = useState(() => new Set(operations.filter(({ isServed }) => isServed).map(({ id }) => id)));
  const [telling, setTelling] = useState<Telling>({ index: 0, phase: 'asking', lit: [] });
  const latest = useRef(0);
  const rides = useRef(Promise.resolve());

  const ask = useCallback(
    async (index: number, isTicked: boolean, turn = ++latest.current) => {
      const isCurrent = () => latest.current === turn;
      const tell = (change: Partial<Telling>) => isCurrent() && setTelling((before) => ({ ...before, ...change }));
      const { id, toolName, isServed } = operations[index]!;
      const { input, tell: put } = conversations[id] ?? {};

      tell({ index, phase: 'asking', reply: undefined, lit: [], milliseconds: undefined });
      if (!isTicked || !isServed || !put) {
        await pause(900);
        tell({ phase: 'told', reply: isTicked ? LOCKED : NO_TOOL });
        return;
      }
      try {
        const [client] = await Promise.all([connectFromBrowser(), fly(scene.current, 'ask')]);
        tell({ phase: 'looking' });
        const startedAt = performance.now();
        const [data] = await Promise.all([
          client.callTool({ name: toolName, arguments: input }).then(({ structuredContent, isError }) => {
            if (isError || !structuredContent) throw new Error(`${toolName} has no answer`);
            tell({ milliseconds: performance.now() - startedAt });
            return (structuredContent as { data: never }).data;
          }),
          fly(scene.current, 'call'),
        ]);
        if (!isCurrent()) return;
        const { reply, lit } = put(data);
        tell({ lit });
        await pause(500);
        if (!isCurrent()) return;
        await fly(scene.current, 'call', true);
        if (!isCurrent()) return;
        await fly(scene.current, 'ask', true);
        tell({ phase: 'told', reply });
      } catch (error) {
        console.error(error);
        tell({ phase: 'failed', reply: NO_ANSWER });
      }
    },
    [operations, scene],
  );

  const toggle = useCallback(
    (index: number, isTicked: boolean) => {
      const { id } = operations[index]!;
      const turn = ++latest.current;
      setTicked((before) => {
        const after = new Set(before);
        if (isTicked) after.add(id);
        else after.delete(id);
        return after;
      });
      setTelling({ index, phase: 'asking', lit: [] });
      rides.current = rides.current.then(() => carry(scene.current, index, isTicked));
      void rides.current.then(() => {
        if (latest.current === turn) void ask(index, isTicked, turn);
      });
    },
    [ask, operations, scene],
  );

  useEffect(() => {
    const start = setTimeout(() => latest.current === 0 && void ask(0, true), 700);
    return () => clearTimeout(start);
  }, [ask]);

  return { ticked, telling, toggle };
}
