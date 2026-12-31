'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useState, type ReactNode } from 'react';

import { countLetters, tellFullBoxes, type FullBoxes, type Mail } from '@/lib/say';
import type { SourceFile } from '@/lib/source';
import { textOf, type ToolCall } from '@/lib/tool-info';

import { Badge } from './badge';
import { CodeFile } from './code-file';
import { Tabs } from './tabs';

type View = 'answer' | 'json' | 'code';

/** A window, with what went over the wire or what the model gets in it. */
export function Window({ title, isBusy, children }: { title: string; isBusy: boolean; children: ReactNode }) {
  return (
    <section aria-label="Answer" aria-busy={isBusy} className="card min-w-0 overflow-hidden">
      <div className="relative flex h-10 items-center justify-center border-b border-line bg-raised font-mono text-[13px] text-muted" aria-hidden="true">
        <span className="absolute left-4 flex gap-1.5">
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
        </span>
        {title}
      </div>
      <div className="p-3.5 sm:p-5">{children}</div>
    </section>
  );
}

/** One tool call: what the model reads, the whole answer, and the code of the tool. */
export function CallView({ call, elapsed, source }: { call?: ToolCall; elapsed?: number; source?: SourceFile }) {
  const [view, setView] = useState<View>('answer');
  const isRunning = !call || call.state === 'input-available';
  const hasFailed = call?.state === 'output-error' || (call?.output as CallToolResult | undefined)?.isError === true;

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2.5">
        <h3 className="min-w-0 font-mono text-[15px] font-semibold break-words">{call ? describeCall(call) : 'Calling the server…'}</h3>
        <p role="status" className="ml-auto text-sm text-muted">
          {elapsed !== undefined && `Answered in ${Math.max(1, Math.round(elapsed))} ms`}
        </p>
        {!isRunning && <Badge kind={hasFailed ? 'bad' : 'good'}>{hasFailed ? 'Error' : 'Done'}</Badge>}
      </div>
      <Tabs<View>
        label="Show"
        selected={view}
        onSelect={setView}
        listClassName="flex gap-5 px-4"
        tabClassName="min-h-11 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
        panelClassName="not-hidden:grid min-h-[17rem] sm:min-h-[24rem] grid-cols-1 content-start border-t border-line"
        tabs={[
          { id: 'answer', name: 'Answer', panel: <Answer call={call} /> },
          { id: 'json', name: 'JSON', panel: <Sheet>{JSON.stringify(call?.output ?? call?.errorText ?? null, null, 2)}</Sheet> },
          {
            id: 'code',
            name: 'Code',
            panel: source ? (
              <div className="min-w-0 [&_pre]:max-h-[31rem]">
                <CodeFile {...source} />
              </div>
            ) : (
              <Note>The code of this tool is not shown here. It is in mcp/tools.</Note>
            ),
          },
        ]}
      />
    </div>
  );
}

function describeCall({ toolName, input }: ToolCall): string {
  const values = Object.entries((input ?? {}) as Record<string, unknown>);
  return `${toolName}(${values.map(([name, value]) => `${name}: ${JSON.stringify(value)}`).join(', ')})`;
}

function Answer({ call }: { call?: ToolCall }) {
  if (!call || call.state === 'input-available') return <Note>Asking the server…</Note>;
  if (call.state === 'output-error') return <Failure title="No answer" message={call.errorText} />;

  const result = call.output as CallToolResult | undefined;
  if (result?.isError) return <Failure title="The tool said no" message={textOf(result)} />;
  const answer = (result?.structuredContent ?? call.output) as Partial<Mail & FullBoxes & LaundryDay>;
  if (answer.letters) return <MailAnswer mail={answer as Mail} />;
  if (answer.times) return <LaundryAnswer {...(answer as LaundryDay)} />;
  if (answer.full) return <FullAnswer boxes={answer as FullBoxes} />;
  return <Sheet>{JSON.stringify(answer, null, 2)}</Sheet>;
}

interface LaundryDay {
  day: string;
  times: { time: string; state: 'yours' | 'taken' | 'free' }[];
}

const List = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="appear p-5 sm:p-7">
    <p className="text-xl leading-snug font-bold tracking-tight">{title}</p>
    <ul className="mt-3 divide-y divide-line">{children}</ul>
  </div>
);

const MailAnswer = ({ mail: { apartment, letters } }: { mail: Mail }) => (
  <List title={`${countLetters(letters.length)} for apartment ${apartment}`}>
    {letters.map(({ from, about }) => (
      <li key={about} className="py-3">
        <span className="block font-semibold">{about}</span>
        <span className="text-[15px] text-muted">From {from}</span>
      </li>
    ))}
  </List>
);

const TIME_WORDS = { yours: 'Yours', taken: 'Taken', free: 'Free' };

const LaundryAnswer = ({ day, times }: LaundryDay) => (
  <List title={`The laundry room on ${day}`}>
    {times.map(({ time, state }) => (
      <li key={time} className="flex items-center justify-between gap-3 py-3">
        <span className="font-semibold">{time}</span>
        <Badge kind={state === 'yours' ? 'good' : state === 'taken' ? 'waiting' : 'quiet'}>{TIME_WORDS[state]}</Badge>
      </li>
    ))}
  </List>
);

const FullAnswer = ({ boxes }: { boxes: FullBoxes }) => (
  <List title={tellFullBoxes(boxes)}>
    {boxes.full.map(({ apartment, letters }) => (
      <li key={apartment} className="flex items-center justify-between gap-3 py-3">
        <span className="font-semibold">Apartment {apartment}</span>
        <span className="text-muted">{countLetters(letters)}</span>
      </li>
    ))}
  </List>
);

function Failure({ title, message }: { title: string; message?: string }) {
  return (
    <div role="alert" className="appear px-6 py-16 text-center">
      <h4 className="text-xl font-bold text-danger">{title}</h4>
      <p className="mx-auto mt-2 max-w-md break-words">{message}</p>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="px-6 py-16 text-center text-muted">{children}</p>;

function Sheet({ children }: { children: ReactNode }) {
  return (
    <pre tabIndex={0} className="max-h-[28rem] w-full overflow-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap">
      {children}
    </pre>
  );
}
