'use client';

import { useState } from 'react';

import { smallSignal } from '@/art/railway';
import { connectFromBrowser } from '@/lib/browser-client';
import { emptyMyDesk, refreshMyDesk, signOut, useMyDesk, type MyDesk } from '@/lib/my-desk';

import { DecidedRow, UnusedYes, WaitingRequest } from './requests';
import { SignIn } from './sign-in';

interface DeskProps {
  /** On a page of its own, it has the title of the page. */
  isPage?: boolean;
  /** The request a link from the AI points at. */
  requestId?: string;
}

/** Where a person sees every refund the AI asked for, and says yes or no. It updates by itself. */
export function Desk({ isPage, requestId }: DeskProps) {
  const desk = useMyDesk();
  const Title = isPage ? 'h1' : 'h2';
  const hasPassword = desk.state === 'locked' || desk.view?.mode === 'password';

  return (
    <section id="desk" aria-labelledby="desk-title" className="page py-16 sm:py-24">
      <Title id="desk-title" className="title">
        Your desk.
        <span className="block">Large refunds wait here.</span>
      </Title>
      <p className="lead">
        The AI gives you a link to this list.{' '}
        {hasPassword ? 'It shows nothing without the password.' : 'It shows nothing to anybody else, because only your browser has the key to the desk.'}
      </p>
      <div className="glow-panel mx-auto mt-12 max-w-4xl p-3 sm:p-8">
        <div className="card overflow-hidden">
          <TopBar desk={desk} />
          <DeskContent desk={desk} requestId={requestId} isPage={isPage} />
        </div>
      </div>
    </section>
  );
}

function TopBar({ desk: { state, view } }: { desk: MyDesk }) {
  const requests = view?.requests ?? [];
  const isUnreachable = state === 'unreachable';
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-4 border-b border-line bg-raised px-4 py-1.5 sm:px-6">
      <p className="mr-auto flex items-center gap-2.5 text-[15px] text-muted" role="status">
        <i className={`size-2.5 rounded-full ${isUnreachable ? 'bg-danger' : state === 'open' ? 'bg-accent' : 'bg-line-strong'}`} aria-hidden="true" />
        {isUnreachable ? 'The server does not answer. Trying again.' : state === 'open' ? 'Updates by itself' : state === 'locked' ? 'Locked' : 'Opening…'}
      </p>
      {isUnreachable && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void refreshMyDesk().catch(() => undefined)}>
          Try now
        </button>
      )}
      {view?.mode === 'password' && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void signOut().catch(console.error)}>
          Sign out
        </button>
      )}
      {view?.mode === 'private' && requests.length > 0 && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void emptyMyDesk().catch(console.error)}>
          Empty the desk
        </button>
      )}
    </div>
  );
}

function DeskContent({ desk: { state, view, clockAhead }, requestId, isPage }: DeskProps & { desk: MyDesk }) {
  if (state === 'locked') return <SignIn />;
  if (!view) return <p className="px-6 py-24 text-center text-muted">{state === 'unreachable' ? 'Your requests show up here when the server answers again.' : 'Opening your desk…'}</p>;
  if (!view.hasStore) return <NoStore />;

  const Heading = isPage ? 'h2' : 'h3';
  const { requests } = view;
  const waiting = requests.filter(({ status }) => status === 'waiting');
  const unused = requests.filter(({ status }) => status === 'approved');
  const decided = requests.filter(({ status }) => status !== 'waiting' && status !== 'approved');
  const isMissing = requestId !== undefined && !requests.some(({ id }) => id === requestId);

  return (
    <div className="grid gap-8 p-4 sm:p-6">
      {isMissing && (
        <p role="alert" className="rounded-xl bg-raised p-4">
          <span className="block font-semibold">This request is not on your desk.</span>
          Another browser asked for it, or it is gone. Open the link in the browser where you saw it first.
        </p>
      )}
      <section aria-labelledby="waiting-title">
        <Heading id="waiting-title" className="text-lg font-bold tracking-tight">
          Waits for you ({waiting.length})
        </Heading>
        {waiting.length > 0 ? (
          <ul className="mt-3 grid gap-3">
            {waiting.map((request) => (
              <WaitingRequest key={request.id} request={request} clockAhead={clockAhead} isLinked={request.id === requestId} />
            ))}
          </ul>
        ) : (
          <NothingWaits canTry={view.mode === 'private'} />
        )}
      </section>
      {unused.length > 0 && (
        <section aria-labelledby="unused-title">
          <Heading id="unused-title" className="text-lg font-bold tracking-tight">
            You said yes, not paid yet
          </Heading>
          <ul className="mt-3 grid gap-3">
            {unused.map((request) => (
              <UnusedYes key={request.id} request={request} clockAhead={clockAhead} />
            ))}
          </ul>
        </section>
      )}
      {decided.length > 0 && (
        <section aria-labelledby="decided-title">
          <Heading id="decided-title" className="text-lg font-bold tracking-tight">
            Earlier
          </Heading>
          <ul className="mt-1 divide-y divide-line">
            {decided.map((request) => (
              <DecidedRow key={request.id} request={request} isLinked={request.id === requestId} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function NothingWaits({ canTry }: { canTry: boolean }) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function askLikeAnAi() {
    setIsBusy(true);
    setProblem(undefined);
    try {
      const client = await connectFromBrowser();
      const answer = await client.callTool({ name: 'refund_ticket', arguments: { ticketId: 'T-256', amount: 160 } });
      await refreshMyDesk();
      const { status, summary } = answer.structuredContent as { status: string; summary: string };
      if (status !== 'waiting') setProblem(summary);
    } catch {
      setProblem('The server did not answer. Try again.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="mt-3 grid items-center gap-x-6 gap-y-2 rounded-xl border border-dashed border-line-strong p-5 sm:grid-cols-[88px_minmax(0,1fr)]">
      <svg className="art scene h-28 w-22 max-sm:hidden" data-signal="go" viewBox="-50 -158 92 172" aria-hidden="true" dangerouslySetInnerHTML={{ __html: smallSignal }} />
      <div>
        <p className="font-semibold">Nothing waits for you.</p>
        <p className="mt-0.5 text-ink-2">A refund shows up here as soon as an AI asks for one that is too large for it.</p>
        {canTry && (
          <button type="button" className="button-plain mt-3" disabled={isBusy} onClick={askLikeAnAi}>
            {isBusy ? 'Asking…' : 'Ask for €160 as an AI'}
          </button>
        )}
        <p role="status" className="text-[15px] text-muted empty:hidden">
          {problem}
        </p>
      </div>
    </div>
  );
}

function NoStore() {
  return (
    <div role="alert" className="grid gap-2 p-6 sm:p-10">
      <p className="text-xl font-bold tracking-tight text-danger">This deployment has no store yet</p>
      <p className="max-w-prose">Without one, it would forget what it paid. So it pays nothing at all until it has one.</p>
      <ol className="mt-1 grid max-w-prose list-decimal gap-1.5 pl-5 marker:text-muted">
        <li>In Vercel, open your project, then Storage, and add Upstash Redis.</li>
        <li>Deploy again.</li>
      </ol>
      <p className="mt-1 max-w-prose text-muted">
        Running it as one process, such as <code className="font-mono text-sm">npm start</code> on your computer? Then <code className="font-mono text-sm">MEMORY_STORE=on</code> is enough.
      </p>
    </div>
  );
}
