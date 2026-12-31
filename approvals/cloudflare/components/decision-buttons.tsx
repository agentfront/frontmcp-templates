'use client';

import { useState } from 'react';

import type { RequestView } from '@/lib/desk-view';
import { decide } from '@/lib/my-desk';
import { formatEuros } from '@/mcp/money';

interface DecisionButtonsProps {
  request: RequestView;
  /** What to do for a no. Without it, a no is sent at once. */
  onNo?: () => void;
}

/** The yes and the no of a person, for one exact refund. */
export function DecisionButtons({ request, onNo }: DecisionButtonsProps) {
  const { isBusy, problem, send } = useDecision(request.id);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="button-primary grow whitespace-nowrap max-sm:px-4" disabled={isBusy} onClick={() => send(true)}>
          Yes, refund {formatEuros(request.cents)}
        </button>
        <button type="button" className="button-plain max-sm:px-4" disabled={isBusy} onClick={() => (onNo ? onNo() : send(false))}>
          No<span className="sr-only">, don&apos;t refund {formatEuros(request.cents)}</span>
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-[15px] text-danger">
          {problem}
        </p>
      )}
    </>
  );
}

export function useDecision(requestId: string) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function send(isYes: boolean, reason?: string) {
    setIsBusy(true);
    setProblem(undefined);
    try {
      await decide(requestId, isYes, reason);
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setIsBusy(false);
    }
  }

  return { isBusy, problem, send: (isYes: boolean, reason?: string) => void send(isYes, reason) };
}
