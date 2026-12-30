import { demoPeople } from '@/house/demo-people';
import type { Holder } from '@/lib/house-view';
import type { Visit } from '@/lib/my-house';
import { countLetters, inMilliseconds, tellFullBoxes } from '@/lib/say';

import { Dots } from '../dots';
import { Portrait } from '../portrait';

function describeHome({ person: { apartment, isCaretaker } }: Visit): string {
  if (apartment === undefined) return 'Signed in, but not on the list of the house';
  return isCaretaker ? `Caretaker, apartment ${apartment}` : `Apartment ${apartment}`;
}

/** One person: the tools their key shows them, the question, and what the server said. */
export function AnswerCard({ holder, visit }: { holder: Holder; visit?: Visit }) {
  const name = visit?.person.name ?? demoPeople.find(({ id }) => id === holder)?.name ?? 'You';
  return (
    <li className="card grid min-w-0 content-start gap-4 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Portrait who={holder} className="size-12" />
        <div className="min-w-0 leading-snug">
          <h3 className="text-xl font-bold tracking-tight break-words">{name}</h3>
          <p className="text-[15px] text-muted">{visit ? describeHome(visit) : 'Not asked yet'}</p>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[15px] text-muted" id={`tools-of-${holder}`}>
          What the server lists
        </p>
        <ul aria-labelledby={`tools-of-${holder}`} className="grid min-h-[8.25rem] content-start gap-1.5 font-mono text-sm">
          {(visit?.tools ?? []).map((tool) => (
            <li key={tool} className={`rounded-lg px-3 py-2 ${tool === 'find_full_mailboxes' ? 'bg-ask-soft font-semibold text-ask' : 'bg-raised'}`}>
              {tool}
            </li>
          ))}
          {!visit && <Dots />}
        </ul>
      </div>

      <div className="border-t border-line pt-4">
        <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">What’s in my mailbox?</p>
        <div className="mt-2.5 text-[15px] leading-snug">{visit ? <Mail visit={visit} /> : <Dots />}</div>
      </div>
    </li>
  );
}

function Mail({ visit: { mail, note, full, took } }: { visit: Visit }) {
  if (!mail) return <p>{note}</p>;
  return (
    <>
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{countLetters(mail.letters.length)}</span>
        <span className="text-sm text-muted">{inMilliseconds(took)}</span>
      </p>
      <ul className="mt-1.5 grid gap-1.5">
        {mail.letters.map(({ from, about }) => (
          <li key={about}>
            <span className="block text-muted">{from}</span>
            {about}
          </li>
        ))}
      </ul>
      {full && (
        <p className="mt-3 rounded-lg bg-ask-soft px-3 py-2 text-ask">
          <span className="font-semibold">{tellFullBoxes(full)}</span> Only the caretaker can ask that.
        </p>
      )}
    </>
  );
}
