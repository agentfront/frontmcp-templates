import { useState } from 'react';

import { doorstep } from '@/art/doorstep';
import type { Attack, AttackResult } from '@/house/attacks';

import type { Holder } from '@/lib/house-view';

import { Badge } from '../badge';
import { Window } from '../stage';
import { Tabs } from '../tabs';
import { ATTACK_WORDS } from './attack-words';

type Side = 'answer' | 'request';

const NAMES: Record<string, string> = { sub: 'Who', aud: 'For which server', exp: 'Good until' };
const isTime = (what: string) => what === 'exp';
const readable = (what: string, value: string) => (isTime(what) ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : value);

/** One try: why it fails, what was changed, and the request and the answer as they were. */
export function AttackView({ attack, attacker, result, isBusy, problem }: { attack?: Attack; attacker: Holder; result?: AttackResult; isBusy: boolean; problem?: string }) {
  return (
    <Window title="What the server says" isBusy={isBusy}>
      {problem && (
        <p role="alert" className="mb-4 text-danger">
          {problem}
        </p>
      )}
      <div className="overflow-hidden rounded-xl border border-line">
        <svg
          className="art doorstep mx-auto w-full max-w-[34rem]"
          viewBox="0 -18 520 338"
          data-lamp={result?.isStopped ? 'red' : undefined}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: doorstep(attack, attacker) }}
        />
        {attack && result ? <Result key={attack} attack={attack} attacker={attacker} result={result} /> : <p className="border-t border-line px-6 py-10 text-center text-muted">{isBusy ? 'Asking the server…' : 'Choose a way to get in.'}</p>}
      </div>
    </Window>
  );
}

function Result({ attack, attacker, result }: { attack: Attack; attacker: Holder; result: AttackResult }) {
  const [side, setSide] = useState<Side>('answer');
  const { status, isStopped, changed } = result;
  return (
    <div>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-y border-line bg-raised px-4 py-2.5">
        <h3 className="min-w-0 font-semibold break-words">{ATTACK_WORDS[attack].title(attacker)}</h3>
        <span className="ml-auto">
          <Badge kind={isStopped ? 'good' : 'bad'}>{isStopped ? 'Stopped' : 'Got in'}</Badge>
        </span>
      </div>
      <p role="status" className="p-4 text-pretty sm:px-5">
        {isStopped ? ATTACK_WORDS[attack].why : 'This got in, and that must never happen. Please report it to the maker of this template.'}
      </p>
      {changed && (
        <dl className="mx-4 mb-4 grid gap-x-4 gap-y-1 rounded-lg bg-raised px-4 py-3 text-[15px] sm:mx-5 sm:max-lg:grid-cols-[9rem_minmax(0,1fr)] xl:grid-cols-[9rem_minmax(0,1fr)]">
          <dt className="text-muted">{NAMES[changed.what] ?? changed.what}</dt>
          <dd className="min-w-0 break-words">
            <del className="text-muted">{readable(changed.what, changed.from)}</del> <ins className="font-semibold text-danger no-underline">{readable(changed.what, changed.to)}</ins>
          </dd>
        </dl>
      )}
      <Tabs<Side>
        label="Show"
        selected={side}
        onSelect={setSide}
        listClassName="flex gap-5 border-t border-line px-4"
        tabClassName="min-h-11 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
        panelClassName="not-hidden:grid min-h-[23rem] grid-cols-1 content-start border-t border-line"
        tabs={[
          { id: 'answer', name: `Answer ${status}`, panel: <Sheet label="Answer">{printAnswer(result)}</Sheet> },
          { id: 'request', name: 'Request', panel: <Sheet label="Request">{printRequest(attack, result)}</Sheet> },
        ]}
      />
    </div>
  );
}

const print = (value: unknown) => JSON.stringify(value, null, 2);

const KEY_WORDS: Record<Attack, string> = {
  'no-key': '',
  'changed-name': 'Bearer … your key with another name in it',
  'other-server': 'Bearer … a key for another server',
  'old-key': 'Bearer … a key that ended yesterday',
  neighbor: 'Bearer … your own good key',
  'hidden-tool': 'Bearer … your own good key',
};

function printRequest(attack: Attack, { method, request: { headers, params } }: AttackResult): string {
  const shown = { ...headers, ...(KEY_WORDS[attack] && { Authorization: KEY_WORDS[attack] }) };
  const lines = Object.entries(shown).map(([name, value]) => `${name}: ${value}`);
  return `POST /mcp\n${lines.join('\n')}\n\n${print({ jsonrpc: '2.0', id: 1, method, params })}`;
}

function printAnswer({ status, challenge, answer }: AttackResult): string {
  const { result, error } = answer;
  const said = result ? { isError: result.isError, content: result.content, structuredContent: result.structuredContent } : { error };
  return [`${status}`, ...(challenge ? [`WWW-Authenticate: ${challenge}`] : []), '', print(said)].join('\n');
}

const Sheet = ({ label, children }: { label: string; children: string }) => (
  <pre tabIndex={0} aria-label={label} className="max-h-[26rem] w-full overflow-auto p-5 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
    {children}
  </pre>
);
