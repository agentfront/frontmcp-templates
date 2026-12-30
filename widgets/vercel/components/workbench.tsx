'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { finishCall, type FinishedCall } from '@/lib/call-tool';
import { startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';
import { useSeen } from '@/lib/use-seen';
import type { ModelContext } from '@/lib/widget-host';

import { Chat } from './chat';
import { Stage } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

type Mode = 'call' | 'ask';

/** The tools a model sees. Call one yourself, or ask an assistant that calls them, and see what the chat shows. */
export function Workbench({ tools, sharedChat }: { tools: ToolInfo[]; sharedChat: boolean }) {
  const [mode, setMode] = useState<Mode>('call');
  const [shown, setShown] = useState<FinishedCall>();
  const [context, setContext] = useState<ModelContext>();
  const latestCallId = useRef<string>(undefined);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const isSeen = useSeen(section);

  /** A new call has a new widget, and what the old one said does not count any more. */
  const showCall = useCallback((call: ToolCall, milliseconds?: number) => {
    if (latestCallId.current !== call.toolCallId) setContext(undefined);
    latestCallId.current = call.toolCallId;
    setShown({ call, milliseconds });
  }, []);

  const callAndShow = useCallback(
    async (tool: ToolInfo, input: Record<string, unknown>) => {
      const pending = startCall(tool, input);
      showCall(pending);
      const { call, milliseconds } = await finishCall(pending);
      if (latestCallId.current === call.toolCallId) showCall(call, milliseconds);
    },
    [showCall],
  );

  // The section opens on a real answer instead of an empty window
  useEffect(() => {
    if (isSeen && tools[0] && !latestCallId.current) void callAndShow(tools[0], { showId: 'dream' });
  }, [isSeen, tools, callAndShow]);

  return (
    <section id="tools" ref={section} aria-labelledby="tools-title" className="page py-16 sm:py-24">
      <h2 id="tools-title" className="title">
        Ask, touch,
        <span className="block">and go on talking.</span>
      </h2>
      <p className="lead">Call a tool yourself, or let an assistant do it. Pick seats on the map, then ask your next question: the model knows what you picked.</p>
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
                  <ToolList
                    tools={tools}
                    isBusy={shown?.call.state === 'input-available'}
                    onCall={(tool, input) => {
                      stage.current?.scrollIntoView({ block: 'nearest' });
                      void callAndShow(tool, input);
                    }}
                  />
                ),
              },
              { id: 'ask', name: 'Ask an AI', panel: <Chat sharedChat={sharedChat} context={context} onCall={showCall} /> },
            ]}
          />
        </div>
        <div ref={stage} className="glow-panel min-w-0 p-1.5 max-lg:mt-4 max-sm:-mx-3 sm:p-8 lg:py-10 lg:pr-10 lg:pl-20">
          <Stage shown={shown} sources={tools.find(({ name }) => name === (shown?.call.toolName ?? 'show_seats'))?.sources} context={context} onModelContext={setContext} />
        </div>
      </div>
    </section>
  );
}
