'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useState, type ReactNode } from 'react';

import { readRun, textOf, type ScriptRun, type ToolCall } from '@/lib/tool-call';

import { Code } from './code';
import { Tabs } from './tabs';

type View = 'answer' | 'script' | 'calls' | 'json';

/** A chat window with one tool call in it: its answer, the script, and the calls that script made on the server. */
export function Stage({ call, elapsed }: { call?: ToolCall; elapsed?: number }) {
  const [view, setView] = useState<View>('answer');
  const isRunning = !call || call.state === 'input-available';
  const run = readRun(call);
  const { script } = (call?.input ?? {}) as { script?: string };
  const hasFailed = call?.state === 'output-error' || (call?.output as CallToolResult | undefined)?.isError === true || (run && run.status !== 'ok');
  const calls = run?.trace ?? [];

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
            <h3 className="min-w-0 font-mono text-[15px] font-semibold break-words">{call ? call.toolName.replace('_', '.') : 'Running the script…'}</h3>
            <p role="status" className="ml-auto text-sm text-muted">
              {elapsed !== undefined && `Answered in ${Math.max(1, Math.round(elapsed))} ms`}
            </p>
            {!isRunning && (
              <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${hasFailed ? 'text-danger' : 'bg-accent-soft text-accent-strong'}`}>
                {hasFailed ? 'Stopped' : 'Done'}
              </span>
            )}
          </div>
          <Tabs<View>
            label="Show"
            selected={view}
            onSelect={setView}
            listClassName="flex gap-5 overflow-x-auto px-4"
            tabClassName="min-h-11 shrink-0 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
            panelClassName="not-hidden:grid min-h-[17rem] sm:min-h-[27rem] grid-cols-1 content-start border-t border-line"
            tabs={[
              { id: 'answer', name: 'Answer', panel: <Answer call={call} run={run} /> },
              { id: 'script', name: 'Script', panel: script ? <Sheet><Code>{script}</Code></Sheet> : <Note>This call sent no script.</Note> },
              { id: 'calls', name: calls.length ? `Calls inside (${calls.length})` : 'Calls inside', panel: <Calls lines={calls} /> },
              { id: 'json', name: 'JSON', panel: <Sheet>{JSON.stringify(call?.output ?? call?.errorText ?? null, null, 2)}</Sheet> },
            ]}
          />
        </div>
      </div>
    </section>
  );
}

const STOPPED: Record<string, string> = {
  illegal_access: 'The server read the script and refused it. None of it ran.',
  timeout: 'The script took too long, so the server stopped it.',
  tool_error: 'A call of the script was refused, so it stopped there.',
  runtime_error: 'The script reached a limit or made a mistake, so the server stopped it.',
};

function Answer({ call, run }: { call?: ToolCall; run?: ScriptRun }) {
  if (!call || call.state === 'input-available') return <Note>Running…</Note>;
  if (call.state === 'output-error') return <Failure title="No answer" message={call.errorText} />;

  const result = call.output as CallToolResult | undefined;
  if (result?.isError) return <Failure title="The tool answered with an error" message={textOf(result)} />;
  if (run && run.status !== 'ok') return <Failure title={STOPPED[run.status] ?? 'The script did not finish.'} message={run.error?.message} />;
  if (run) {
    return (
      <>
        <p className="px-5 pt-4 text-ink-2">
          {run.trace?.length ? `The script made ${run.trace.length} ${run.trace.length === 1 ? 'call' : 'calls'} on the server. Only this came back:` : 'Only this came back:'}
        </p>
        <Sheet>{JSON.stringify(run.result, null, 2) ?? 'nothing'}</Sheet>
      </>
    );
  }
  return <Sheet>{JSON.stringify(result?.structuredContent ?? (result && textOf(result)), null, 2)}</Sheet>;
}

function Calls({ lines }: { lines: string[] }) {
  if (!lines.length) return <Note>No calls. A script that is refused makes none.</Note>;
  return (
    <ol tabIndex={0} aria-label="Calls the script made" className="max-h-[27rem] overflow-y-auto px-5 py-3 font-mono text-sm leading-relaxed">
      {lines.map((line) => (
        <li key={line} className="py-0.5 break-words">
          {line}
        </li>
      ))}
    </ol>
  );
}

function Failure({ title, message }: { title: string; message?: string }) {
  return (
    <div role="alert" className="appear px-6 py-16 text-center">
      <h4 className="mx-auto max-w-md text-xl font-bold text-balance text-danger">{title}</h4>
      <p className="mx-auto mt-3 max-w-lg font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">{message}</p>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="px-6 py-16 text-center text-muted">{children}</p>;

function Sheet({ children }: { children: ReactNode }) {
  return (
    <pre tabIndex={0} className="max-h-[27rem] w-full overflow-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap">
      {children}
    </pre>
  );
}
