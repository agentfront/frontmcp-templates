'use client';

import { useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/mcp-client';
import { startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';

import { Chat } from './chat';
import { Stage } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

type Mode = 'call' | 'ask';

/** Every tool of the server. Call one yourself, or ask an assistant that calls them, and see what a chat shows. */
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
    // Runs once: the section opens on a real answer instead of an empty window
  }, []);

  return (
    <section id="tools" aria-labelledby="tools-title" className="page py-16 sm:py-24">
      <h2 id="tools-title" className="title">
        Call every tool.
        <span className="block">See what the chat sees.</span>
      </h2>
      <p className="lead">Pick a tool on the left, or let an AI pick it. On the right is what ChatGPT or Claude shows, and the code behind it.</p>
      <div className="mt-12 grid lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
        <div className="card relative z-10 flex min-w-0 flex-col p-4 sm:p-6 lg:mt-10 lg:-mr-10">
          <Tabs<Mode>
            label="How to use the server"
            selected={mode}
            onSelect={setMode}
            listClassName="mb-4 grid grid-cols-2 gap-1 rounded-full bg-raised p-1"
            tabClassName="min-h-11 rounded-full font-semibold text-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
            panelClassName="not-hidden:flex min-h-0 flex-1 flex-col"
            tabs={[
              { id: 'call', name: 'Call a tool', panel: <ToolList tools={tools} isBusy={call?.state === 'input-available'} onCall={callAndShow} /> },
              { id: 'ask', name: 'Ask an AI', panel: <Chat sharedChat={sharedChat} onCall={showCall} /> },
            ]}
          />
        </div>
        <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
          <Stage call={call} elapsed={elapsed} source={tools.find(({ name }) => name === call?.toolName)?.source} />
        </div>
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
