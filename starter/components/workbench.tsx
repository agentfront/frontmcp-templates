'use client';

import { useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/mcp-client';
import { startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';

import { Chat } from './chat';
import { Stage } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

type Mode = 'call' | 'ask';

/** What you do is on the left: call a tool, or ask an assistant that calls them. What the tool shows is on the right. */
export function Workbench({ tools, sharedChat }: { tools: ToolInfo[]; sharedChat: boolean }) {
  const [mode, setMode] = useState<Mode>('call');
  const [call, setCall] = useState<ToolCall>();
  const [elapsed, setElapsed] = useState<number>();
  const latestCallId = useRef<string>(undefined);
  const stage = useRef<HTMLDivElement>(null);

  function showCall(shown: ToolCall, milliseconds?: number) {
    latestCallId.current = shown.toolCallId;
    setCall(shown);
    setElapsed(milliseconds);
  }

  async function callTool(tool: ToolInfo, input: Record<string, unknown>) {
    const pending = startCall(tool, input);
    showCall(pending);
    const { finished, milliseconds } = await runCall(pending, input);
    if (latestCallId.current === pending.toolCallId) showCall(finished, milliseconds);
  }

  function callAndShow(tool: ToolInfo, input: Record<string, unknown>) {
    stage.current?.scrollIntoView({ block: 'nearest' });
    void callTool(tool, input);
  }

  useEffect(() => {
    const first = tools.find((tool) => tool.widgetUri) ?? tools[0];
    if (!first) return;
    const examples = first.fields.flatMap(({ name, examples: [example] }) => (example ? [[name, example]] : []));
    void callTool(first, Object.fromEntries(examples));
    // Runs once: the page opens on a real answer instead of an empty stage
  }, []);

  return (
    <section className="grid lg:min-h-[calc(100dvh-9.5rem)] lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col p-4 sm:p-6">
        <Tabs<Mode>
          label="How to use the server"
          selected={mode}
          onSelect={setMode}
          listClassName="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-raised p-1"
          tabClassName="min-h-11 rounded-md font-semibold text-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
          panelClassName="not-hidden:flex min-h-0 flex-1 flex-col"
          tabs={[
            { id: 'call', name: 'Call a tool', panel: <ToolList tools={tools} isBusy={call?.state === 'input-available'} onCall={callAndShow} /> },
            { id: 'ask', name: 'Ask an AI', panel: <Chat sharedChat={sharedChat} onCall={showCall} /> },
          ]}
        />
      </div>
      <div ref={stage} className="grid min-w-0">
        <Stage call={call} elapsed={elapsed} />
      </div>
    </section>
  );
}

async function runCall(call: ToolCall, input: Record<string, unknown>): Promise<{ finished: ToolCall; milliseconds?: number }> {
  const { type, toolName, toolCallId, toolMetadata } = call;
  const base = { type, toolName, toolCallId, toolMetadata, input };
  try {
    const client = await connectFromBrowser();
    const startedAt = performance.now();
    const output = await client.callTool({ name: toolName, arguments: input });
    return { finished: { ...base, state: 'output-available', output }, milliseconds: performance.now() - startedAt };
  } catch (error) {
    console.error(error);
    const errorText = 'The server did not answer. Check that it runs, then call the tool again.';
    return { finished: { ...base, state: 'output-error', errorText } };
  }
}
