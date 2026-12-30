'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useState } from 'react';

import type { SourceFile } from '@/lib/source';
import type { ToolCall } from '@/lib/tool-info';

import { CodeFile } from './code-file';
import { Tabs } from './tabs';
import { Widget, WidgetPlaceholder } from './widget';

type View = 'widget' | 'json' | 'code';

/** A chat window with one tool call in it: as the widget a chat draws, and as the JSON the model reads. */
export function Stage({ call, elapsed, source }: { call?: ToolCall; elapsed?: number; source?: SourceFile }) {
  const [view, setView] = useState<View>('widget');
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
        Any AI chat
      </div>
      <div className="p-3.5 sm:p-5">
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2.5">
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
            label="Show the answer as"
            selected={view}
            onSelect={setView}
            listClassName="flex gap-5 px-4"
            tabClassName="min-h-11 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
            panelClassName="not-hidden:grid min-h-[17rem] sm:min-h-[21rem] grid-cols-1 content-center border-t border-line"
            tabs={[
              { id: 'widget', name: 'Widget', panel: <Answer call={call} /> },
              { id: 'json', name: 'JSON', panel: <Json value={call?.output ?? call?.errorText ?? null} /> },
              {
                id: 'code',
                name: 'Code',
                panel: source ? (
                  <div className="min-w-0 self-start [&_pre]:max-h-[31rem]">
                    <CodeFile {...source} />
                  </div>
                ) : (
                  <p className="px-6 py-8 text-center text-muted">The code of this tool is not shown here. It is in mcp/tools.</p>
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
  if (!call) return <WidgetPlaceholder />;
  if (call.state === 'output-error') return <Failure title="No answer" message={call.errorText} />;

  const result = call.output as CallToolResult | undefined;
  if (result?.isError) return <Failure title="The tool answered with an error" message={textOf(result)} />;
  if (call.toolMetadata?.app) return <Widget key={call.toolCallId} call={call} />;
  if (!result) return <WidgetPlaceholder />;
  return (
    <div className="grid self-start">
      <p className="px-5 pt-4 text-ink-2">This tool has no widget, so the chat says the answer in its own words. The model reads this:</p>
      <Json value={'structuredContent' in result ? result.structuredContent : textOf(result)} />
    </div>
  );
}

function textOf(result: CallToolResult): string {
  const content = 'content' in result && Array.isArray(result.content) ? result.content : [];
  return content.map((part) => (part.type === 'text' ? String(part.text) : '')).join('\n');
}

function Failure({ title, message }: { title: string; message?: string }) {
  return (
    <div role="alert" className="appear px-6 py-8 text-center">
      <h4 className="text-xl font-bold text-danger">{title}</h4>
      <p className="mx-auto mt-2 max-w-md break-words">{message}</p>
    </div>
  );
}

function Json({ value }: { value: unknown }) {
  return (
    <pre tabIndex={0} className="max-h-[28rem] w-full self-start overflow-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap">
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  );
}
