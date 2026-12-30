'use client';

import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';

import { house, SCENE } from '@/art/house';
import { key } from '@/art/key';
import type { Figure } from '@/art/people';
import { demoPeople } from '@/house/demo-people';
import type { Person } from '@/lib/house-view';
import { goToProvider, signOut, useMyHouse, type Visit } from '@/lib/my-house';
import { countLetters, inMilliseconds, tellFullBoxes, tellMail, timeOf } from '@/lib/say';
import { DEPLOY } from '@/lib/site';

import { Badge } from '../badge';
import { Dots } from '../dots';
import { MissingHint } from '../missing-notice';
import { Portrait } from '../portrait';
import { ProviderButton } from '../provider-button';
import { useStory, type Asker, type Telling } from './use-story';

const at = ({ x, y }: { x: number; y: number }) => ({ '--x': x, '--y': y }) as CSSProperties;

/** On the free sky beside the house. */
const KEY_AT = { x: 0.826, y: 0.135 };
/** Under the garden, where nothing stands. */
const TALK_AT = { x: 0.332, y: 0.762 };

const homeOf = ({ apartment, isCaretaker }: { apartment: number; isCaretaker?: boolean }) => (isCaretaker ? 'The caretaker' : `Apartment ${apartment}`);

/** The start of the page: three people ask the same, and the server gives each of them their own answer. */
export function HouseStory() {
  const scene = useRef<SVGSVGElement>(null);
  const { telling, ask, play, stop } = useStory(scene);
  const { view, state } = useMyHouse();
  const drawing = useMemo(() => ({ __html: house() }), []);
  const isProvider = view?.mode === 'provider';
  const me = isProvider ? view.people[0] : undefined;

  return (
    <section className="story border-b border-line">
      <div className="story-words page pt-9 wide:pt-12">
        <h1 className="text-[clamp(2.9rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          Same question. <span className="block text-accent">Your answer.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 wide:max-w-[21.5rem]">
          {isProvider
            ? 'Everybody asks this server the same thing. Their key says who they are, so each of them hears about their own mail.'
            : 'Three people ask one server the same thing. Their keys say who they are, so each of them hears about their own mail.'}
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="An apartment house in the evening, cut open so every room shows. The house is an MCP server. A person comes to the front door, and the light goes on in their own room only. Letters fly there from their own mailbox."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-talk page">
        <div className="scene-canvas">
          {view?.missing ? (
            <div className="talk" style={at(TALK_AT)}>
              <MissingHint missing={view.missing} />
            </div>
          ) : (
            <>
              <div className="key-tag" style={at(KEY_AT)}>
                <KeyTag telling={telling} person={view?.people.find(({ holder }) => holder === telling.who)} />
              </div>
              <div className="talk" style={at(TALK_AT)}>
                <Talk telling={telling} isUnreachable={state === 'unreachable'} />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="page story-picker">
        <p className="sr-only" aria-live="polite">
          {describe(telling)}
        </p>
        <div className="max-w-[30rem] wide:max-w-[20rem] wide:min-[1340px]:max-w-[22rem]">
          <p className="mb-2 font-semibold" id="who-asks">
            Who asks?
          </p>
          <ul aria-labelledby="who-asks" className="card overflow-hidden">
            {!isProvider && demoPeople.map((person) => <AskerRow key={person.id} who={person.id} name={person.name} about={homeOf(person)} telling={telling} onAsk={ask} isOff={Boolean(view?.missing)} />)}
            {me && <AskerRow who="me" name={me.name} about={me.apartment === undefined ? 'Not on the list' : homeOf({ ...me, apartment: me.apartment })} telling={telling} onAsk={ask} />}
            <AskerRow who="stranger" name="Somebody" about="Has no key" telling={telling} onAsk={ask} isOff={Boolean(view?.missing)} />
          </ul>
          <p className="mt-1.5 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px] leading-snug text-muted">
            {!isProvider && 'Made-up people, no passwords.'}
            {!isProvider && !view?.missing && (
              <button type="button" className="link min-h-11 font-semibold" onClick={telling.isPlaying ? stop : play}>
                {telling.isPlaying ? 'Stop' : 'Play again'}
              </button>
            )}
            {me && (
              <button type="button" className="link min-h-11 font-semibold" onClick={() => void signOut()}>
                Sign out
              </button>
            )}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {isProvider && !me ? (
            <ProviderButton onPress={goToProvider} isOff={Boolean(view.missing)} />
          ) : (
            <a className="button-primary max-sm:px-5" href={DEPLOY}>
              Deploy your own
            </a>
          )}
          <a className="button-plain max-sm:px-5" href="#break-in">
            Try to get in
          </a>
        </div>
      </div>
    </section>
  );
}

interface AskerRowProps {
  who: Asker;
  name: string;
  about: string;
  telling: Telling;
  isOff?: boolean;
  onAsk: (who: Asker) => void;
}

function AskerRow({ who, name, about, telling, isOff, onAsk }: AskerRowProps) {
  const isHere = telling.who === who;
  return (
    <li className="not-last:border-b not-last:border-line">
      <button type="button" aria-pressed={isHere} disabled={isOff} className="flex min-h-15 w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-raised aria-pressed:bg-accent-soft" onClick={() => onAsk(who)}>
        <Portrait who={who} />
        <span className="mr-auto leading-snug">
          <span className="block font-semibold">
            <span className="sr-only">Ask as </span>
            {name}
          </span>
          <span className="block text-[15px] text-muted">{about}</span>
        </span>
        <AskerState who={who} telling={telling} />
      </button>
    </li>
  );
}

/** What became of the question, by the server's own words. */
function AskerState({ who, telling }: { who: Asker; telling: Telling }) {
  const { visits } = useMyHouse();
  const isHere = telling.who === who;
  if (isHere && (telling.step === 'coming' || telling.step === 'asking')) return <Badge kind="waiting">{telling.step === 'coming' ? 'At the door' : 'Asks'}</Badge>;
  if (who === 'stranger') return isHere && telling.refusal ? <Badge kind="bad">Refused, {telling.refusal.status}</Badge> : <Badge kind="quiet">Not yet</Badge>;
  const visit = visits[who];
  if (visit?.note) return <Badge kind="quiet">No mailbox</Badge>;
  return visit?.mail ? <Badge kind="good">{countLetters(visit.mail.letters.length)}</Badge> : <Badge kind="quiet">Not yet</Badge>;
}

/** What the key in the hand of this person says. */
function KeyTag({ telling, person }: { telling: Telling; person?: Person }) {
  if (telling.who === 'stranger') {
    return (
      <Tag who="stranger" title="No key">
        <TagLine name="So the door">stays shut</TagLine>
      </Tag>
    );
  }
  if (!person || !telling.who) return null;
  return (
    <Tag key={person.holder} who={person.holder} title={person.holder === 'me' ? 'Your key' : `${person.name}’s key`} hasExtraTooth={person.isCaretaker}>
      <TagLine name="Good for">this server</TagLine>
      <TagLine name="Good until">{timeOf(person.key.until)}</TagLine>
      {person.isCaretaker && <TagLine name="Opens">one more door</TagLine>}
    </Tag>
  );
}

function Tag({ who, title, hasExtraTooth, children }: { who: Figure; title: string; hasExtraTooth?: boolean; children: ReactNode }) {
  return (
    <div className="card appear p-3.5 pt-3">
      {who !== 'stranger' && <svg className={`art of-${who} mb-1.5 h-9`} viewBox="0 0 96 50" aria-hidden="true" dangerouslySetInnerHTML={{ __html: key(hasExtraTooth) }} />}
      <p className="font-bold tracking-tight">{title}</p>
      <dl className="mt-0.5 text-[15px] leading-snug">{children}</dl>
    </div>
  );
}

const TagLine = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex flex-wrap gap-x-1.5">
    <dt className="text-muted">{name}</dt>
    <dd className="font-semibold">{children}</dd>
  </div>
);

/** The question, which is always the same, and the answer of the server. */
function Talk({ telling, isUnreachable }: { telling: Telling; isUnreachable: boolean }) {
  const { step, visit, refusal, problem, who } = telling;
  if (problem || isUnreachable) {
    return (
      <p role="alert" className="card border-danger p-4 text-danger">
        {problem ?? 'The server did not answer. Reload the page.'}
      </p>
    );
  }
  if (!who) return null;
  return (
    <>
      <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">What’s in my mailbox?</p>
      <div className="mt-2 rounded-2xl rounded-bl-sm border border-line-strong bg-surface px-3.5 py-2.5 shadow-card">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <code className="font-mono text-[13px]">get_my_mail</code>
          {step === 'refused' && refusal ? <Badge kind="bad">{refusal.status} Unauthorized</Badge> : visit ? <span className="text-sm text-muted">{inMilliseconds(visit.took)}</span> : <Dots />}
        </p>
        {step === 'refused' && <p className="appear mt-1 text-[15px] leading-snug">Without a key, the server tells nothing. It only says where to sign in.</p>}
        {visit && <Answer key={visit.person.holder} visit={visit} />}
      </div>
    </>
  );
}

function Answer({ visit: { mail, note, full } }: { visit: Visit }) {
  if (!mail) return <p className="appear mt-1 text-[15px] leading-snug">{note}</p>;
  return (
    <div className="appear mt-1 text-[15px] leading-snug">
      <p>{tellMail(mail)}</p>
      {full && (
        <p className="mt-1.5 border-t border-line pt-1.5">
          <code className="font-mono text-[13px]">find_full_mailboxes</code> <span className="font-semibold">{tellFullBoxes(full)}</span>
        </p>
      )}
    </div>
  );
}

function describe({ step, visit, problem, who }: Telling): string {
  if (problem) return problem;
  if (step === 'refused') return 'Somebody without a key was refused.';
  if (!visit || who !== visit.person.holder) return '';
  const answer = visit.mail ? tellMail(visit.mail) : visit.note;
  return `${visit.person.name} asked. ${answer} ${visit.full ? tellFullBoxes(visit.full) : ''}`;
}

