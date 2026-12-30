'use client';

import { useState } from 'react';

import { resultOf, type FinishedCall } from '@/lib/call-tool';
import type { SourceFile } from '@/lib/source';
import { textOf, type ToolCall } from '@/lib/tool-info';
import type { ModelContext } from '@/lib/widget-host';

import { Badge } from './badge';
import { CodeFile } from './code-file';
import { Tabs } from './tabs';
import { WidgetFrame } from './widget-frame';
import { Window } from './window';

type View = 'shown' | 'read' | 'code';

interface StageProps {
  shown?: FinishedCall;
  sources?: SourceFile[];
  context?: ModelContext;
  onModelContext: (context: ModelContext) => void;
}

/** A chat window with one tool call in it: what the person sees, what the model reads, and the code. */
export function Stage({ shown, sources, context, onModelContext }: StageProps) {
  const [view, setView] = useState<View>('shown');
  const call = shown?.call;
  const isRunning = call?.state === 'input-available';
  const hasFailed = call?.state === 'output-error' || resultOf(call)?.isError === true;
  const hasWidget = Boolean(call?.toolMetadata?.app) && !isRunning && !hasFailed;

  return (
    <Window title="Any AI chat" isBusy={isRunning}>
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2.5">
          <h3 className="min-w-0 font-mono text-[15px] font-semibold break-words">{call ? describeCall(call) : 'No call yet'}</h3>
          <p role="status" className="ml-auto text-sm text-muted">
            {shown?.milliseconds !== undefined && `Answered in ${Math.max(1, Math.round(shown.milliseconds))} ms`}
          </p>
          {call && !isRunning && <Badge kind={hasFailed ? 'bad' : 'good'}>{hasFailed ? 'Error' : 'Done'}</Badge>}
        </div>
        <Tabs<View>
          label="Show"
          selected={view}
          onSelect={setView}
          listClassName="flex gap-4 px-3 whitespace-nowrap sm:gap-5 sm:px-4"
          tabClassName="min-h-11 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
          panelClassName="not-hidden:grid min-h-[26rem] grid-cols-1 content-start border-t border-line"
          tabs={[
            { id: 'shown', name: 'You see', panel: <Shown call={call} hasWidget={hasWidget} onModelContext={onModelContext} /> },
            { id: 'read', name: 'The model reads', panel: <Sheet>{readByModel(call)}</Sheet> },
            {
              id: 'code',
              name: 'Code',
              panel: sources ? (
                <div className="min-w-0 divide-y divide-line [&_pre]:max-h-[31rem]">
                  {sources.map((source) => (
                    <CodeFile key={source.path} {...source} />
                  ))}
                </div>
              ) : (
                <p className="px-6 py-16 text-center text-muted">The code of this tool is not shown here. It is in mcp/tools.</p>
              ),
            },
          ]}
        />
      </div>
      {hasWidget && context && (
        <section aria-label="What the model knows from the page" className="mt-4 rounded-xl border border-ask p-4">
          <h3 className="mb-1.5 text-[15px] font-bold">What the model knows from the page</h3>
          <code className="font-mono text-[13px] break-words">{context.text}</code>
          <p className="mt-2 text-[15px] text-muted">It goes along with your next question in the chat.</p>
        </section>
      )}
    </Window>
  );
}

function readByModel(call?: ToolCall): string {
  if (!call) return 'Nothing yet.';
  if (call.state === 'input-available') return 'Asking the server…';
  const hasImage = JSON.stringify(resultOf(call)?.content ?? []).includes('"type":"image"');
  return (call.errorText ?? textOf(resultOf(call)).trim()) + (hasImage ? '\n\nAnd the picture, as an image.' : '');
}

function describeCall({ toolName, input }: ToolCall): string {
  const values = Object.entries((input ?? {}) as Record<string, unknown>);
  return `${toolName}(${values.map(([name, value]) => `${name}: ${JSON.stringify(value)}`).join(', ')})`;
}

function Shown({ call, hasWidget, onModelContext }: { call?: ToolCall; hasWidget: boolean; onModelContext: (context: ModelContext) => void }) {
  if (!call) return <p className="px-6 py-24 text-center text-muted">Call a tool, and its answer shows up here.</p>;
  if (call.state === 'input-available') return <p className="py-16 text-center text-muted">Asking the server…</p>;
  const result = resultOf(call);
  if (call.state === 'output-error' || result?.isError) {
    return (
      <div role="alert" className="appear px-6 py-16 text-center">
        <h4 className="text-xl font-bold text-danger">{result ? 'The tool said no' : 'No answer'}</h4>
        <p className="mx-auto mt-2 max-w-md break-words">{call.errorText ?? textOf(result)}</p>
      </div>
    );
  }
  if (hasWidget) {
    return (
      <div className="py-2 sm:p-4">
        <WidgetFrame call={call} isWide onModelContext={onModelContext} />
      </div>
    );
  }
  return (
    <>
      <p className="px-5 pt-5 text-ink-2">This tool has no page, so the chat says the answer in its own words. The model reads this:</p>
      <Sheet>{JSON.stringify(result?.structuredContent ?? textOf(result), null, 2)}</Sheet>
    </>
  );
}

const Sheet = ({ children }: { children: string }) => (
  <pre tabIndex={0} aria-label="What the model reads" className="max-h-[34rem] w-full overflow-auto p-5 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
    {children}
  </pre>
);
