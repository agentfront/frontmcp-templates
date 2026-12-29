'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/mcp-client';
import { ORDER_STEPS, type Order } from '@/mcp/orders';

/** `track_order`'s answer: the order, and what to say about it. */
export type Answer = Order & { summary: string };

export type Phase = 'asking' | 'looking' | 'answering' | 'told' | 'failed';

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function trackOrder(id: string): Promise<Answer> {
  const client = await connectFromBrowser();
  const { structuredContent } = await client.callTool({ name: 'track_order', arguments: { id } });
  return structuredContent as Answer;
}

/** Plays one question: it goes to the server, the tool really runs, and the parcel moves to where the answer says. */
export function useStory(first: Answer, travel: (way: 'question' | 'answer', step: number) => Promise<void>) {
  const [id, setId] = useState(first.id);
  const [answer, setAnswer] = useState(first);
  const [phase, setPhase] = useState<Phase>('told');
  const [step, setStep] = useState(ORDER_STEPS.indexOf(first.step));
  const [milliseconds, setMilliseconds] = useState<number>();
  const latest = useRef(0);
  const hasOpened = useRef(false);

  const ask = useCallback(
    async (orderId: string) => {
      hasOpened.current = true;
      const turn = ++latest.current;
      const isCurrent = () => latest.current === turn;
      setId(orderId);
      setPhase('asking');
      setStep(0);
      setMilliseconds(undefined);
      try {
        await connectFromBrowser();
        const startedAt = performance.now();
        const [found] = await Promise.all([
          trackOrder(orderId).then((result) => {
            if (isCurrent()) setMilliseconds(performance.now() - startedAt);
            return result;
          }),
          travel('question', 0).then(() => isCurrent() && setPhase('looking')),
        ]);
        const target = ORDER_STEPS.indexOf(found.step);
        if (!prefersStillness()) await pause(450);
        if (!isCurrent()) return;
        setPhase('answering');
        await travel('answer', 0);
        for (let next = 1; next <= target && isCurrent(); next++) {
          if (!prefersStillness()) await pause(next === 3 ? 1_250 : 650);
          if (isCurrent()) setStep(next);
        }
        if (!isCurrent()) return;
        setAnswer(found);
        setPhase('told');
      } catch (error) {
        console.error(error);
        if (isCurrent()) setPhase('failed');
      }
    },
    [travel],
  );

  useEffect(() => {
    const start = setTimeout(() => !hasOpened.current && void ask(first.id), 700);
    return () => clearTimeout(start);
  }, [ask, first.id]);

  return { id, answer, phase, step, milliseconds, ask };
}
