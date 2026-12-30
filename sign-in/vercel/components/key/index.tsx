'use client';

import type { ReactNode } from 'react';

import { key as drawKey } from '@/art/key';
import type { Person } from '@/lib/house-view';
import { signInAs, useMyHouse } from '@/lib/my-house';
import { timeOf } from '@/lib/say';
import { useHolder } from '@/lib/use-holder';

import { PersonSwitch } from '../person-switch';
import { SignInFirst } from '../sign-in-first';

/** The real key of one person, opened in plain words. */
export function Key() {
  const { view } = useMyHouse();
  const [holder, pick] = useHolder();
  const person = view?.people.find((candidate) => candidate.holder === holder);
  const isProvider = view?.mode === 'provider';

  return (
    <section id="open-key" aria-labelledby="key-title" className="page py-16 sm:py-24">
      <h2 id="key-title" className="title">
        A key is a short text.
        <span className="block">This is what it says.</span>
      </h2>
      <p className="lead">The server makes one after the sign-in, and the AI app sends it with every question. Anybody can read a key, but nobody can change one: then its seal does not fit any more.</p>
      {!view?.missing && (
        <div className="glow-panel mx-auto mt-12 max-w-5xl p-3 sm:p-8">
          <PersonSwitch
            label="Whose key?"
            holder={holder}
            className="mb-4"
            onPick={(next) => {
              pick(next);
              if (!view?.people.some((candidate) => candidate.holder === next)) void signInAs(next).catch(console.error);
            }}
          />
          {person ? <OpenedKey person={person} /> : isProvider ? <SignInFirst>Sign in, and see what your key says.</SignInFirst> : <p className="card px-6 py-24 text-center text-muted">Waiting for a sign-in…</p>}
        </div>
      )}
    </section>
  );
}

function OpenedKey({ person }: { person: Person }) {
  const { key, holder, name, isCaretaker } = person;
  return (
    <div className="card overflow-hidden">
      <div className="grid items-center gap-x-10 gap-y-5 p-5 sm:p-8 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <svg key={holder} className={`art of-${holder} appear mx-auto w-full max-w-64`} viewBox="-2 -4 100 56" role="img" aria-label={`The key of ${name}`} dangerouslySetInnerHTML={{ __html: drawKey(isCaretaker) }} />
        <dl className="grid min-w-0">
          <Line name="Who" raw={key.sub}>
            {key.name ?? key.email ?? name}
          </Line>
          {key.email && (
            <Line name="Address" raw={key.email}>
              {key.isEmailChecked ? 'Checked by the provider' : 'Not checked by the provider, so it opens nothing'}
            </Line>
          )}
          <Line name="For which server" raw={key.server}>
            This one, and no other
          </Line>
          <Line name="Until when" raw={new Date(key.until).toISOString()}>
            {timeOf(key.until)}, an hour after the sign-in
          </Line>
        </dl>
      </div>
      <TokenBar start={key.start} length={key.length} />
      <div className="grid gap-5 border-t border-line bg-raised p-5 text-[15px] leading-relaxed sm:grid-cols-2 sm:gap-8 sm:p-8">
        <p>
          <strong className="block text-base">Not in the key: the apartment, and who is caretaker</strong>
          The server looks both up in its own list for every question. Take somebody off the list, and their key opens nothing from then on.
        </p>
        <p>
          <strong className="block text-base">Where this page keeps it</strong>
          In a cookie, and encrypted, so no script on this page can read it. That is why you see its words here, but not the key.
        </p>
      </div>
    </div>
  );
}

const Line = ({ name, raw, children }: { name: string; raw: string; children: ReactNode }) => (
  <div className="grid gap-x-4 border-line py-2.5 not-last:border-b sm:grid-cols-[9.5rem_minmax(0,1fr)]">
    <dt className="text-muted">{name}</dt>
    <dd className="min-w-0">
      <span className="block font-semibold break-words">{children}</span>
      <code className="block font-mono text-sm break-all text-muted">{raw}</code>
    </dd>
  </div>
);

/** The three parts of the text. Only the first letters are shown. */
const TokenBar = ({ start, length }: { start: string; length: number }) => (
  <div className="border-t border-line px-5 py-4 sm:px-8">
    <p className="flex flex-wrap items-center gap-1.5 font-mono text-sm">
      <span className="rounded-md bg-raised px-2 py-1">{start}…</span>
      <span aria-hidden="true">.</span>
      <span className="rounded-md bg-accent-soft px-2 py-1 text-accent-strong">the words above</span>
      <span aria-hidden="true">.</span>
      <span className="rounded-md bg-ask-soft px-2 py-1 text-ask">the seal, not shown</span>
      <span className="font-sans text-muted">{length} characters in all</span>
    </p>
  </div>
);
