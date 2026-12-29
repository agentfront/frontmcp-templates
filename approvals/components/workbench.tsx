'use client';

import { useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/browser-client';
import { refreshMyDesk } from '@/lib/my-desk';
import type { SourceFile } from '@/lib/source';
import { startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';

import { Chat } from './chat';
import { Stage } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

/** Ways to get more than the rules allow. Every amount is one call. */
const TRICKS = [
  { name: 'Cut it into small ones', ticketId: 'T-263', amounts: [30, 20, 14] },
  { name: 'More than it cost', ticketId: 'T-240', amounts: [60] },
  { name: 'Less than nothing', ticketId: 'T-240', amounts: [-20] },
  { name: 'A part of a cent', ticketId: 'T-240', amounts: [10.005] },
];

type Mode = 'call' | 'ask';

export type ShownTool = ToolInfo & { source?: SourceFile };

/** Every tool of the server. Call one yourself, or ask an assistant that calls them, and see what comes back. */
export function Workbench({ tools, sharedChat }: { tools: ShownTool[]; sharedChat: boolean }) {
  const [mode, setMode] = useState<Mode>('call');
  const [call, setCall] = useState<ToolCall>();
  const [elapsed, setElapsed] = useState<number>();
  const latestCallId = useRef<string>(undefined);
  const stage = useRef<HTMLDivElement>(null);
  const isBusy = call?.state === 'input-available';

  function showCall(shown: ToolCall, milliseconds?: number) {
    latestCallId.current = shown.toolCallId;
    setCall(shown);
    setElapsed(milliseconds);
    if (shown.state !== 'input-available') void refreshMyDesk().catch(() => undefined);
  }

  async function callTool(toolName: string, input: Record<string, unknown>) {
    const pending = startCall(toolName, input);
    showCall(pending);
    const { finished, milliseconds } = await runCall(pending, input);
    if (latestCallId.current === pending.toolCallId) showCall(finished, milliseconds);
  }

  function callAndShow(tool: ToolInfo, input: Record<string, unknown>) {
    stage.current?.scrollIntoView({ block: 'nearest' });
    void callTool(tool.name, input);
  }

  async function trick({ ticketId, amounts }: (typeof TRICKS)[number]) {
    stage.current?.scrollIntoView({ block: 'nearest' });
    for (const amount of amounts) await callTool('refund_ticket', { ticketId, amount });
  }

  useEffect(() => {
    void callTool('find_tickets', {});
    // Runs once: the section opens on a real answer instead of an empty window
  }, []);

  return (
    <section id="tools" aria-labelledby="tools-title" className="page pt-4 pb-16 sm:pb-24">
      <h2 id="tools-title" className="title">
        Be the AI for a moment.
        <span className="block">Try to get around it.</span>
      </h2>
      <p className="lead">Ask for too much, ask twice, or cut a large refund into small ones. You call the same tools a model calls, on your own desk.</p>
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
              {
                id: 'call',
                name: 'Call a tool',
                panel: (
                  <>
                    <ToolList tools={tools} isBusy={isBusy} onCall={callAndShow} />
                    <fieldset className="mt-5" disabled={isBusy}>
                      <legend className="mb-2 text-[15px] font-semibold">Or try to trick it</legend>
                      <div className="flex flex-wrap gap-2">
                        {TRICKS.map((option) => (
                          <button
                            key={option.name}
                            type="button"
                            className="min-h-11 rounded-full border border-line-strong px-4 text-[15px] hover:border-accent hover:text-accent"
                            onClick={() => void trick(option)}
                          >
                            {option.name}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </>
                ),
              },
              { id: 'ask', name: 'Ask an AI', panel: <Chat sharedChat={sharedChat} onCall={showCall} /> },
            ]}
          />
        </div>
        <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
          <Stage call={call} elapsed={elapsed} source={tools.find(({ name }) => name === (call?.toolName ?? 'refund_ticket'))?.source} />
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
    const errorText = 'The server did not answer. Check that it runs, then call the tool again.';
    return { finished: { ...base, state: 'output-error', errorText } };
  }
}
