'use client';

import { clearMyHarbour, refreshMyHarbour, signOut, useMyHarbour, type MyHarbour } from '@/lib/my-harbour';

import { MissingNotice } from '../missing-notice';
import { Letters } from './letters';
import { Ships } from './ships';
import { SignIn } from './sign-in';

/** The ships and the inbox of this browser. With `isPage`, it has the title of the page. */
export function Harbour({ isPage }: { isPage?: boolean }) {
  const harbour = useMyHarbour();
  const Title = isPage ? 'h1' : 'h2';
  const hasPassword = harbour.state === 'locked' || harbour.view?.mode === 'password';

  return (
    <section id="letters" aria-labelledby="letters-title" className="page py-16 sm:py-24">
      <Title id="letters-title" className="title">
        Every letter has a seal.
        <span className="block">Look inside.</span>
      </Title>
      <p className="lead">
        Tick the ships you want to hear about, and let one in.{' '}
        {hasPassword ? 'This harbour opens only with the password.' : 'Nobody else sees this harbour, because only your browser has the key to it.'}
      </p>
      <div className="glow-panel mx-auto mt-12 max-w-6xl p-3 sm:p-8">
        <div className="card overflow-hidden">
          <TopBar harbour={harbour} />
          <Content harbour={harbour} />
        </div>
      </div>
    </section>
  );
}

function TopBar({ harbour: { state, view } }: { harbour: MyHarbour }) {
  const isUnreachable = state === 'unreachable';
  const words = { opening: 'Opening…', open: 'Updates by itself', locked: 'Locked', unreachable: 'The server does not answer. Trying again.' };
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-4 border-b border-line bg-raised px-4 py-1.5 sm:px-6">
      <p className="mr-auto flex items-center gap-2.5 text-[15px] text-muted" role="status">
        <i className={`size-2.5 rounded-full ${isUnreachable ? 'bg-danger' : state === 'open' ? 'bg-accent' : 'bg-line-strong'}`} aria-hidden="true" />
        {words[state]}
      </p>
      {isUnreachable && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void refreshMyHarbour().catch(() => undefined)}>
          Try now
        </button>
      )}
      {view && view.arrivals.length > 0 && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void clearMyHarbour().catch(console.error)}>
          Send all ships out again
        </button>
      )}
      {view?.mode === 'password' && (
        <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => void signOut().catch(console.error)}>
          Sign out
        </button>
      )}
    </div>
  );
}

function Content({ harbour: { state, view } }: { harbour: MyHarbour }) {
  if (state === 'locked') return <SignIn />;
  if (!view) return <p className="px-6 py-24 text-center text-muted">{state === 'unreachable' ? 'Your ships and letters show up here when the server answers again.' : 'Opening your harbour…'}</p>;
  if (view.missing) return <MissingNotice missing={view.missing} />;
  return (
    <div className="grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <Ships arrivals={view.arrivals} />
      <Letters letters={view.letters} />
    </div>
  );
}
