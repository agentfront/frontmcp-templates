'use client';

import type { CallToolResult } from '@ai-sdk/mcp';
import { useState } from 'react';

import type { ToolCall } from '@/lib/tool-info';

import { Tabs } from './tabs';
import { Widget, WidgetPlaceholder } from './widget';

type View = 'widget' | 'json';

/** Shows what one tool call answered: as the widget an AI app draws, and as the JSON the model reads. */
export function Stage({ call, elapsed }: { call?: ToolCall; elapsed?: number }) {
  const [view, setView] = useState<View>('widget');

  return (
    <section
      aria-label="Answer"
      aria-busy={!call || call.state === 'input-available'}
      className="stage flex min-h-[26rem] min-w-0 flex-col bg-stage p-4 text-on-stage sm:p-6"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="min-w-0 break-words font-mono font-semibold">{call ? describeCall(call) : 'Calling the server…'}</h2>
        <p role="status" className="text-[15px]">
          {elapsed !== undefined && `Answered in ${Math.max(1, Math.round(elapsed))} ms`}
        </p>
      </div>
      <Tabs<View>
        label="Show the answer as"
        selected={view}
        onSelect={setView}
        listClassName="mt-2 flex gap-5 border-b border-stage-line"
        tabClassName="min-h-11 border-b-2 border-transparent font-medium aria-selected:border-on-stage aria-selected:font-semibold"
        panelClassName="not-hidden:grid flex-1 grid-cols-1 content-center py-6"
        tabs={[
          { id: 'widget', name: 'Widget', panel: <Answer call={call} /> },
          { id: 'json', name: 'JSON', panel: <Json value={call?.output ?? call?.errorText ?? null} /> },
        ]}
      />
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
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <p>This tool has no widget, so an AI app says the answer in its own words. This is what the model reads:</p>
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
    <div role="alert" className="appear mx-auto w-full max-w-2xl rounded-xl bg-surface p-6 text-ink">
      <h3 className="text-lg font-bold text-danger">{title}</h3>
      <p className="mt-1.5 break-words">{message}</p>
    </div>
  );
}

function Json({ value }: { value: unknown }) {
  return (
    <pre
      tabIndex={0}
      className="mx-auto max-h-[32rem] w-full max-w-2xl overflow-auto rounded-xl bg-surface p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap text-ink"
    >
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  );
}
