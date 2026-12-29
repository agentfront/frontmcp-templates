'use client';

import { useEffect, useRef, useState } from 'react';

import { answers } from '@/lib/examples';
import { connectFromBrowser } from '@/lib/mcp-client';
import type { ToolSummary } from '@/lib/server-tools';
import { startCall, type ToolCall } from '@/lib/tool-call';

import { Chat } from './chat';
import { ScriptForm } from './script-form';
import { Stage } from './stage';
import { Tabs } from './tabs';
import { ToolSearch } from './tool-search';

type Mode = 'script' | 'search' | 'ask';

/** Send a script yourself, search as a model does, or ask an assistant that does both, and see what comes back. */
export function Workbench({ tools, sharedChat }: { tools: ToolSummary[]; sharedChat: boolean }) {
  const [mode, setMode] = useState<Mode>('script');
  const [call, setCall] = useState<ToolCall>();
  const [elapsed, setElapsed] = useState<number>();
  const latestCallId = useRef<string>(undefined);
  const stage = useRef<HTMLDivElement>(null);
  const isBusy = call?.state === 'input-available';

  function showCall(shown: ToolCall, milliseconds?: number) {
    latestCallId.current = shown.toolCallId;
    setCall(shown);
    setElapsed(milliseconds);
  }

  async function send(toolName: string, input: Record<string, unknown>) {
    const pending = startCall(toolName, input);
    showCall(pending);
    const { finished, milliseconds } = await runCall(pending, input);
    if (latestCallId.current === pending.toolCallId) showCall(finished, milliseconds);
  }

  function sendAndShow(toolName: string, input: Record<string, unknown>) {
    stage.current?.scrollIntoView({ block: 'nearest' });
    void send(toolName, input);
  }

  useEffect(() => {
    void send('codecall.execute', { script: answers[0]!.script });
    // Runs once: the section opens on a real answer instead of an empty window
  }, []);

  return (
    <section id="script" aria-labelledby="script-title" className="page py-16 sm:py-24">
      <h2 id="script-title" className="title">
        Send it a script.
        <span className="block">Then try to break it.</span>
      </h2>
      <p className="lead">Every script runs in a sandbox on the server, with a time limit and a list of tools it may call. Change one and see for yourself.</p>
      <div className="mt-12 grid lg:grid-cols-[minmax(0,29rem)_minmax(0,1fr)] lg:items-start">
        <div className="card relative z-10 flex min-w-0 flex-col p-4 sm:p-6 lg:mt-10 lg:-mr-10">
          <Tabs<Mode>
            label="How to use the server"
            selected={mode}
            onSelect={setMode}
            listClassName="mb-4 grid grid-cols-3 gap-1 rounded-full bg-raised p-1"
            tabClassName="min-h-11 rounded-full font-semibold text-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
            panelClassName="not-hidden:flex min-h-0 flex-1 flex-col"
            tabs={[
              { id: 'script', name: 'Script', panel: <ScriptForm isBusy={isBusy} onRun={(script) => sendAndShow('codecall.execute', { script })} /> },
              { id: 'search', name: 'Search', panel: <ToolSearch tools={tools} isBusy={isBusy} onSearch={(query) => sendAndShow('codecall.search', { queries: [query] })} /> },
              { id: 'ask', name: 'Ask an AI', panel: <Chat sharedChat={sharedChat} onCall={showCall} /> },
            ]}
          />
        </div>
        <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
          <Stage call={call} elapsed={elapsed} />
        </div>
      </div>
    </section>
  );
}

async function runCall(call: ToolCall, input: Record<string, unknown>): Promise<{ finished: ToolCall; milliseconds?: number }> {
  const { type, toolName, toolCallId } = call;
  const base = { type, toolName, toolCallId, input };
  try {
    const client = await connectFromBrowser();
    const startedAt = performance.now();
    const output = await client.callTool({ name: toolName, arguments: input });
    return { finished: { ...base, state: 'output-available', output }, milliseconds: performance.now() - startedAt };
  } catch (error) {
    console.error(error);
    const errorText = 'The server did not answer. Check that it runs, then try again.';
    return { finished: { ...base, state: 'output-error', errorText } };
  }
}
