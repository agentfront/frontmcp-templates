'use client';

import { letter as drawLetter } from '@/art/bird';
import type { Letter } from '@/lib/harbour-view';
import { useFollowing } from '@/lib/page-app';
import { tellArrival, timeOf, timeToArrive } from '@/lib/say';

import { Badge } from '../badge';

/** What arrived at the page's own inbox, newest first. */
export function Letters({ letters }: { letters: Letter[] }) {
  return (
    <section aria-labelledby="inbox-title" className="min-w-0 p-4 sm:p-6">
      <h3 id="inbox-title" className="text-lg font-bold tracking-tight">
        Letters to this page ({letters.length})
      </h3>
      {letters.length > 0 ? (
        <ul className="mt-3 grid gap-3">
          {letters.map((letter, index) => (
            <LetterCard key={letter.id} letter={letter} isOpen={index === 0} />
          ))}
        </ul>
      ) : (
        <NoLetters />
      )}
    </section>
  );
}

function LetterCard({ letter, isOpen }: { letter: Letter; isOpen: boolean }) {
  return (
    <li className="appear min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2 p-4 pb-2">
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-semibold">{tellArrival(letter)}</p>
          <p className="mt-0.5 text-[15px] text-muted">
            <code className="font-mono text-sm">{letter.event}</code> at {timeOf(letter.happenedAt)}, here after {timeToArrive(letter)}
          </p>
        </div>
        <Badge kind="good">Seal is right</Badge>
      </div>
      <details open={isOpen} className="group">
        <summary className="link mx-4 mb-1 flex min-h-11 w-fit cursor-pointer items-center text-[15px] font-semibold">The request as it came</summary>
        <RawLetter letter={letter} />
      </details>
    </li>
  );
}

const EXPLAINED: Record<string, string> = {
  'webhook-id': 'The same when it is sent again',
  'webhook-timestamp': 'More than five minutes off is refused',
  'webhook-signature': 'The seal, over the id, the time and the body',
};

function RawLetter({ letter: { headers, body } }: { letter: Letter }) {
  return (
    <div className="border-t border-line bg-raised">
      <dl className="grid gap-y-2 p-4 text-sm">
        {Object.entries(headers).map(([name, value]) => (
          <div key={name} className="grid gap-x-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
            <dt className="font-mono font-semibold">{name}</dt>
            <dd className="min-w-0">
              <span className="font-mono break-all">{value}</span>
              {EXPLAINED[name] && <span className="block text-muted">{EXPLAINED[name]}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <pre tabIndex={0} aria-label="Body" className="overflow-x-auto border-t border-line p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap">
        {JSON.stringify(JSON.parse(body), null, 2)}
      </pre>
    </div>
  );
}

function NoLetters() {
  const following = [...useFollowing().keys()];
  return (
    <div className="mt-3 grid items-center gap-x-6 gap-y-2 rounded-xl border border-dashed border-line-strong p-5 sm:grid-cols-[88px_minmax(0,1fr)]">
      <svg className="art h-20 w-22 max-sm:hidden" viewBox="-24 -18 48 38" aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawLetter() }} />
      <div>
        <p className="font-semibold">No letters yet.</p>
        <p className="mt-0.5 text-ink-2">
          {following.length > 0 ? `This page waits for the ${following.join(' and the ')}. Let one in, and its letter shows up here.` : 'Tick a ship first. Without that, it comes in and nobody is told.'}
        </p>
      </div>
    </div>
  );
}
