'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { FORK_STOP, STOPS } from '@/art/railway';
import type { RequestView } from '@/lib/desk-view';
import { connectFromBrowser } from '@/lib/browser-client';
import { emptyMyDesk, readMyDesk, refreshMyDesk, whenMyDeskChanges } from '@/lib/my-desk';
import { textOf } from '@/lib/tool-info';
import type { RefundAnswer } from '@/mcp/refund-answer';

import { questions } from './questions';
import { ringServer } from './ring';
import { TrainYard, type Train } from './trains';

/** One call as the page tells it: what the AI sent, and what the server answered. */
export interface Told {
  ticketId: string;
  amount: number;
  status?: RefundAnswer['status'] | 'failed';
  summary?: string;
}

export interface Telling {
  question: number;
  isRunning: boolean;
  signal: 'stop' | 'go';
  call?: Told;
  /** The request at the red signal. */
  held?: string;
  /** Requests the server has paid, but whose train is still on its way. */
  underway: string[];
  /** Why the AI sends this call. */
  intro?: string;
  /** The end of the story, or what went wrong. */
  note?: string;
}

/** A newer question took over the railway. */
class Superseded extends Error {}

const AT_THE_SIGNAL = 2_600;
const BETWEEN = 900;
const BEFORE_LEAVING = 550;

const pause = (milliseconds: number) =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? Promise.resolve() : new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

interface Asked extends Told {
  requestId?: string;
  /** Who let it through, once it is paid. */
  allowedBy?: RequestView['allowedBy'];
}

async function askForRefund(ticketId: string, amount: number): Promise<Asked> {
  const client = await connectFromBrowser();
  const result = await client.callTool({ name: 'refund_ticket', arguments: { ticketId, amount } });
  await refreshMyDesk();
  if (result.isError) return { ticketId, amount, status: 'failed', summary: textOf(result) };
  const { status, summary, requestId } = result.structuredContent as unknown as RefundAnswer;
  return { ticketId, amount, status, summary, requestId, allowedBy: findRequest(requestId)?.allowedBy };
}

const findRequest = (requestId?: string) => readMyDesk().view?.requests.find(({ id }) => id === requestId);

/** Coins on the wagons: the more a refund is, the more of them. */
const pilesFor = (amount: number) => (amount > 100 ? [[6, 8, 7], [8, 6, 7]] : amount > 30 ? [[4, 5]] : [[2, 3]]);

/** Sends the AI's calls to the server, and a train for each. The visitor's yes or no decides which one passes the signal. */
export function useStory(scene: RefObject<SVGSVGElement | null>) {
  const [telling, setTelling] = useState<Telling>({ question: 0, isRunning: true, signal: 'stop', underway: [] });
  const latest = useRef(0);
  const yard = useRef<TrainYard>(undefined);
  /** Trains with a paid refund on them. They go on to the cash office, whatever is asked next. */
  const paid = useRef(new Set<Train>());

  const play = useCallback(
    async (order: number[]) => {
      if (!scene.current) return;
      const turn = ++latest.current;
      const railway = (yard.current ??= new TrainYard(scene.current));
      const check = () => {
        if (latest.current !== turn) throw new Superseded();
      };
      const tell = (change: Partial<Telling>) => {
        check();
        setTelling((before) => ({ ...before, ...change }));
      };
      const wait = (milliseconds: number) => pause(milliseconds).then(check);
      const setUnderway = (requestId: string, isUnderway: boolean) =>
        setTelling((before) => ({ ...before, underway: [...before.underway.filter((id) => id !== requestId), ...(isUnderway ? [requestId] : [])] }));

      /** The refund is paid, so this train arrives, also when the visitor asks something else meanwhile. */
      async function arrive(train: Train, { requestId = '', allowedBy }: Asked) {
        if (!railway.trains.has(train)) return;
        paid.current.add(train);
        setUnderway(requestId, true);
        const hasSignal = allowedBy === 'person';
        if (hasSignal) void showGreenFor(train);
        await train.leaveThroughOffice(hasSignal ? 'asks' : 'alone');
        paid.current.delete(train);
        railway.remove(train);
        setUnderway(requestId, false);
      }

      /** Green for exactly this train: the signal falls back when its last wagon is past. */
      async function showGreenFor(train: Train) {
        setTelling((before) => ({ ...before, signal: 'go' }));
        await train.passes(STOPS.signal + train.length);
        setTelling((before) => ({ ...before, signal: 'stop' }));
      }

      async function sendBack(train: Train) {
        await train.goHome();
        check();
        railway.remove(train);
      }

      /** One call, and its train. It takes the way that the server's answer says. */
      async function send(ticketId: string, amount: number) {
        const train = railway.add({ color: amount > 100 ? 'violet' : 'blue', piles: pilesFor(amount), label: `€${amount}` });
        tell({ call: { ticketId, amount } });
        void train.driveTo(FORK_STOP);
        const call = await askForRefund(ticketId, amount);
        ringServer(scene.current);
        if (call.status === 'paid') return finish(train, call);
        check();
        await train.driveTo(STOPS.signal);
        tell({ call });
        if (call.status === 'waiting') return waitAtSignal(train, call);
        await wait(AT_THE_SIGNAL);
        await sendBack(train);
      }

      /** The next train may leave while a small one is still on its way. After a yes, this one arrives first. */
      async function finish(train: Train, call: Asked) {
        const arrival = arrive(train, call);
        tell({ call });
        if (call.allowedBy === 'person') await arrival;
        else await Promise.race([arrival, train.passes(FORK_STOP + train.length + 140)]);
        check();
      }

      async function waitAtSignal(train: Train, { ticketId, amount, requestId = '' }: Asked) {
        tell({ held: requestId });
        const status = await whenDecided(requestId);
        tell({ held: undefined, signal: status === 'approved' ? 'go' : 'stop' });
        await wait(BEFORE_LEAVING);
        const call: Asked = status === 'expired' ? { ticketId, amount, status, summary: 'No answer came, so nothing was paid.' } : await askForRefund(ticketId, amount);
        if (call.status !== 'paid') {
          tell({ call, signal: 'stop', note: call.status === 'refused' ? 'The same call gets the same no for an hour.' : undefined });
          await wait(BETWEEN);
          return sendBack(train);
        }
        await finish(train, call);
        await wait(BETWEEN);
        tell({ intro: 'Now the AI sends the same call again:' });
        await send(ticketId, amount);
        tell({ note: 'One yes, one train. A yes never pays twice.' });
      }

      try {
        setTelling((before) => ({ ...before, question: order[0]!, isRunning: true, signal: 'stop', held: undefined, call: undefined, intro: undefined, note: undefined }));
        const others = [...railway.trains].filter((train) => !paid.current.has(train));
        await Promise.all(others.map((train) => train.goHome(true)));
        check();
        for (const train of others) if (!paid.current.has(train)) railway.remove(train);

        for (const [index, question] of order.entries()) {
          if (index > 0) await wait(BETWEEN);
          tell({ question, intro: undefined, note: undefined });
          for (const { ticketId, amount } of questions[question]!.refunds) await send(ticketId, amount);
        }
        tell({ isRunning: false });
      } catch (error) {
        if (error instanceof Superseded || latest.current !== turn) return;
        console.error(error);
        for (const train of railway.trains) if (!paid.current.has(train)) void train.goHome();
        setTelling((before) => ({ ...before, isRunning: false, held: undefined, note: 'No answer. Check that the server runs, then ask again.' }));
      }
    },
    [scene],
  );

  /** The first visit starts small and then waits for a person. A later one starts with what still waits. */
  const start = useCallback(async () => {
    await refreshMyDesk().catch(() => undefined);
    if (latest.current > 0) return;
    const requests = readMyDesk().view?.requests ?? [];
    const waiting = questions.findIndex(({ refunds }) => refunds.some((refund) => requests.some((request) => isWaiting(request, refund))));
    if (waiting >= 0) return play([waiting]);
    return play(requests.length > 0 ? [1] : [0, 1]);
  }, [play]);

  useEffect(() => {
    const timer = setTimeout(() => void start(), 400);
    return () => {
      clearTimeout(timer);
      yard.current?.stop();
      yard.current = undefined;
    };
  }, [start]);

  const startAgain = async () => {
    await emptyMyDesk();
    await play([0, 1]);
  };

  return { telling, ask: (question: number) => void play([question]), startAgain: () => void startAgain().catch(console.error) };
}

const isWaiting = ({ ticketId, cents, status }: RequestView, refund: { ticketId: string; amount: number }) =>
  ticketId === refund.ticketId && cents === refund.amount * 100 && status === 'waiting';

/** Waits for the yes or the no, wherever it is given: at the signal, in the list below, or in another tab. */
function whenDecided(requestId: string): Promise<RequestView['status']> {
  return new Promise((resolve) => {
    const stop = whenMyDeskChanges(() => {
      const status = findRequest(requestId)?.status ?? 'expired';
      if (readMyDesk().state !== 'open' || status === 'waiting') return;
      stop();
      resolve(status);
    });
  });
}
