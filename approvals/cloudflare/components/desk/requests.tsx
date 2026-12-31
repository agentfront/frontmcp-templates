'use client';

import { useState, type FormEvent } from 'react';

import type { RequestView } from '@/lib/desk-view';
import { formatEuros } from '@/mcp/money';

import { Countdown } from '../countdown';
import { DecisionButtons, useDecision } from '../decision-buttons';
import { StatusBadge } from '../status-badge';

const timeOf = (moment: number) => new Date(moment).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function WaitingRequest({ request, clockAhead, isLinked }: { request: RequestView; clockAhead: number; isLinked: boolean }) {
  const { id, ticketId, passenger, trip, whatHappened, cents, priceCents, createdAt, endsAt } = request;
  const [isSayingNo, setIsSayingNo] = useState(false);

  return (
    <li className={`appear rounded-xl border p-4 sm:p-5 ${isLinked ? 'border-ask ring-3 ring-ask-soft' : 'border-line-strong'}`}>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <p className="text-3xl font-bold tracking-tight">{formatEuros(cents)}</p>
          <p className="mt-1 font-semibold">
            {passenger}, {trip}
          </p>
          <p className="text-ink-2">{whatHappened}</p>
          <p className="mt-1.5 text-[15px] text-muted">
            Ticket {ticketId} cost {formatEuros(priceCents)}. Asked at {timeOf(createdAt)}.
          </p>
        </div>
        <div>
          {isSayingNo ? <SayNo requestId={id} onBack={() => setIsSayingNo(false)} /> : <DecisionButtons request={request} onNo={() => setIsSayingNo(true)} />}
          <p className="mt-2.5 text-[15px] text-muted">
            <Countdown endsAt={endsAt!} clockAhead={clockAhead} /> left. After that, it expires and nothing is paid.
          </p>
        </div>
      </div>
    </li>
  );
}

function SayNo({ requestId, onBack }: { requestId: string; onBack: () => void }) {
  const [reason, setReason] = useState('');
  const { isBusy, problem, send } = useDecision(requestId);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(false, reason.trim() || undefined);
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor={`reason-${requestId}`} className="mb-1.5 block text-[15px] font-semibold">
        Why not? <span className="font-normal text-muted">The AI reads it.</span>
      </label>
      <input
        id={`reason-${requestId}`}
        className="control"
        placeholder="You can leave it empty"
        autoFocus
        autoComplete="off"
        maxLength={200}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="mt-2 flex gap-2">
        <button type="submit" className="button-primary grow" disabled={isBusy}>
          Say no
        </button>
        <button type="button" className="button-plain" onClick={onBack}>
          Back
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-[15px] text-danger">
          {problem}
        </p>
      )}
    </form>
  );
}

/** A yes waits for the AI's next call. Until then it can be taken back. */
export function UnusedYes({ request, clockAhead }: { request: RequestView; clockAhead: number }) {
  const { isBusy, problem, send } = useDecision(request.id);
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-line-strong p-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-semibold">
          {formatEuros(request.cents)} for {request.passenger}, ticket {request.ticketId}
        </p>
        <p className="text-[15px] text-muted">
          Tell the AI that you approved it. It calls the tool again, and that pays it. <Countdown endsAt={request.endsAt!} clockAhead={clockAhead} /> left.
        </p>
        {problem && (
          <p role="alert" className="text-[15px] text-danger">
            {problem}
          </p>
        )}
      </div>
      <button type="button" className="button-plain" disabled={isBusy} onClick={() => send(false)}>
        Take it back
      </button>
    </li>
  );
}

function describeEnd({ status, allowedBy, endsAt, reason }: RequestView): string {
  if (status === 'paid') return allowedBy === 'person' ? 'After your yes' : 'By the AI alone, within its limit';
  if (status === 'expired') return 'Nobody answered, or the yes was not used in time';
  return `${reason ? `“${reason}” ` : ''}The same call gets this no until ${timeOf(endsAt!)}`;
}

export function DecidedRow({ request, isLinked }: { request: RequestView; isLinked: boolean }) {
  const { ticketId, passenger, cents, status, createdAt } = request;
  return (
    <li className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-3 ${isLinked ? '-mx-3 rounded-xl bg-raised px-3' : ''}`}>
      <p className="min-w-0">
        <span className="font-semibold tabular-nums">{formatEuros(cents)}</span> for {passenger}, ticket {ticketId}
      </p>
      <StatusBadge status={status} />
      <p className="text-[15px] break-words text-muted">
        {timeOf(createdAt)}. {describeEnd(request)}.
      </p>
    </li>
  );
}
