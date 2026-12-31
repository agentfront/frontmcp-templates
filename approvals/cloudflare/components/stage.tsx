'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useState, type ReactNode } from 'react';

import type { SourceFile } from '@/lib/source';
import { textOf, type ToolCall } from '@/lib/tool-info';
import { formatEuros } from '@/mcp/money';
import type { RefundAnswer } from '@/mcp/refund-answer';

import { CodeFile } from './code-file';
import { StatusBadge } from './status-badge';
import { Tabs } from './tabs';

type View = 'answer' | 'json' | 'code';

/** A chat window with one tool call in it: what the model reads, the whole answer, and the code of the tool. */
export function Stage({ call, elapsed, source }: { call?: ToolCall; elapsed?: number; source?: SourceFile }) {
  const [view, setView] = useState<View>('answer');
  const isRunning = !call || call.state === 'input-available';
  const hasFailed = call?.state === 'output-error' || (call?.output as CallToolResult | undefined)?.isError === true;

  return (
    <section aria-label="Answer" aria-busy={isRunning} className="card min-w-0 overflow-hidden">
      <div className="relative flex h-10 items-center justify-center border-b border-line bg-raised font-mono text-[13px] text-muted" aria-hidden="true">
        <span className="absolute left-4 flex gap-1.5">
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
        </span>
        What the model gets
      </div>
      <div className="p-3.5 sm:p-5">
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2.5">
            <h3 className="min-w-0 font-mono text-[15px] font-semibold break-words">{call ? describeCall(call) : 'Calling the server…'}</h3>
            <p role="status" className="ml-auto text-sm text-muted">
              {elapsed !== undefined && `Answered in ${Math.max(1, Math.round(elapsed))} ms`}
            </p>
            {!isRunning && (
              <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${hasFailed ? 'text-danger' : 'bg-accent-soft text-accent-strong'}`}>
                {hasFailed ? 'Error' : 'Done'}
              </span>
            )}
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
      </div>
    </section>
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
  const refund = result?.structuredContent as RefundAnswer | undefined;
  if (refund?.nextStep) return <Refund answer={refund} />;
  const found = result?.structuredContent as { tickets?: FoundTicket[] } | undefined;
  if (found?.tickets) return <Tickets tickets={found.tickets} />;
  return <Sheet>{JSON.stringify(refund ?? (result && textOf(result)), null, 2)}</Sheet>;
}

/** A refund in the words the model reads. */
function Refund({ answer }: { answer: RefundAnswer }) {
  const { status, summary, nextStep, reason, approvalPage } = answer;
  return (
    <div className="appear grid justify-items-start gap-4 p-5 sm:p-7">
      <StatusBadge status={status} />
      <p className="text-xl leading-snug font-bold tracking-tight">{summary}</p>
      {reason && <p className="border-l-3 border-danger pl-3">“{reason}”</p>}
      <div>
        <p className="text-sm font-semibold text-muted">What the model should do next</p>
        <p className="mt-0.5 max-w-prose">{nextStep}</p>
      </div>
      {approvalPage && (
        <div className="min-w-0 max-w-full">
          <p className="text-sm font-semibold text-muted">The link it gives to the person</p>
          <a className="link mt-0.5 inline-block font-mono text-sm break-all" href={approvalPage}>
            {approvalPage}
          </a>
          <p className="mt-2 text-[15px] text-muted">The link is only an address. Who opens it still needs the key to the desk, which the model never has.</p>
        </div>
      )}
    </div>
  );
}

interface FoundTicket {
  ticketId: string;
  passenger: string;
  trip: string;
  price: number;
  refunded: number;
}

function Tickets({ tickets }: { tickets: FoundTicket[] }) {
  if (tickets.length === 0) return <Note>No ticket has this in it.</Note>;
  return (
    <ul tabIndex={0} aria-label="Tickets" className="max-h-[34rem] divide-y divide-line overflow-y-auto px-5">
      {tickets.map(({ ticketId, passenger, trip, price, refunded }) => (
        <li key={ticketId} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-x-3 py-2.5">
          <span className="font-mono text-sm leading-6 font-semibold">{ticketId}</span>
          <span className="min-w-0">
            {passenger}
            <span className="block text-[15px] text-muted">{trip}</span>
          </span>
          <span className="text-right font-semibold tabular-nums">
            {formatEuros(Math.round(price * 100))}
            {refunded > 0 && <span className="block text-[15px] font-normal text-muted">{formatEuros(Math.round(refunded * 100))} refunded</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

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
