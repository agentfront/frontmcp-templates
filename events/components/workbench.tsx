'use client';

import { useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/browser-client';
import { useMyHarbour } from '@/lib/my-harbour';
import { ask } from '@/lib/page-app';
import type { SourceFile } from '@/lib/source';
import { describeTool, startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';

import { Chat } from './chat';
import { Requests, type Wire } from './requests/requests';
import { WireView } from './requests/wire-view';
import { CallView, Window } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

type Mode = 'requests' | 'call' | 'ask';

interface WorkbenchProps {
  sources: Record<string, SourceFile>;
  sharedChat: boolean;
}

/** The life of a subscription, every tool of the server, and an assistant that uses both. */
export function Workbench(props: WorkbenchProps) {
  const { state, view } = useMyHarbour();
  const isOpen = state !== 'locked' && !view?.missing;
  return (
    <section id="requests" aria-labelledby="requests-title" className="page pt-4 pb-16 sm:pb-24">
      <h2 id="requests-title" className="title">
        Be the AI app for a moment.
        <span className="block">See every request.</span>
      </h2>
      <p className="lead">This page signed in to the server as ChatGPT would. Send the same requests one by one, or ask in the chat and let it wait for you.</p>
      {isOpen ? <Bench {...props} /> : <p className="card mx-auto mt-12 max-w-xl p-8 text-center text-muted">{view?.missing ? 'This part works as soon as the deployment has everything it needs.' : 'Sign in to the harbour above first.'}</p>}
    </section>
  );
}

function Bench({ sources, sharedChat }: WorkbenchProps) {
  const [mode, setMode] = useState<Mode>('requests');
  const [tools, setTools] = useState<ToolInfo[]>();
  const [wire, setWire] = useState<Wire>();
  const [problem, setProblem] = useState<string>();
  const [isSending, setIsSending] = useState(true);
  const [call, setCall] = useState<ToolCall>();
  const [elapsed, setElapsed] = useState<number>();
  const latestCallId = useRef<string>(undefined);
  const stage = useRef<HTMLDivElement>(null);
  const isCalling = call?.state === 'input-available';

  function showCall(shown: ToolCall, milliseconds?: number) {
    latestCallId.current = shown.toolCallId;
    setCall(shown);
    setElapsed(milliseconds);
  }

  async function callTool(toolName: string, input: Record<string, unknown>) {
    const pending = startCall(toolName, input);
    showCall(pending);
    const { finished, milliseconds } = await runCall(pending, input);
    if (latestCallId.current === pending.toolCallId) showCall(finished, milliseconds);
  }

  async function send(step: () => Promise<Wire>) {
    setIsSending(true);
    setProblem(undefined);
    try {
      setWire(await step());
    } catch (error) {
      setProblem(error instanceof TypeError ? 'The server did not answer. Try again.' : (error as Error).message);
    } finally {
      setIsSending(false);
    }
  }

  function showStage() {
    stage.current?.scrollIntoView({ block: 'nearest' });
  }

  useEffect(() => {
    void send(async () => ({ kind: 'request', meaning: 'The events of this server, with what you may ask for and what a letter says.', exchange: await ask('events/list') }));
    connectFromBrowser()
      .then((client) => client.listTools())
      .then((list) => setTools(list.tools.map(describeTool)))
      .catch((error: unknown) => {
        console.error(error);
        setTools([]);
      });
    // Runs once: the section opens on a real answer instead of an empty window
  }, []);

  return (
    <div className="mt-12 grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <div className="card relative z-10 flex min-w-0 flex-col p-4 sm:p-6 lg:mt-10 lg:-mr-10">
        <Tabs<Mode>
          label="How to use the server"
          selected={mode}
          onSelect={setMode}
          listClassName="mb-4 grid grid-cols-3 gap-1 rounded-full bg-raised p-1"
          tabClassName="min-h-11 rounded-full px-1 font-semibold text-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
          panelClassName="not-hidden:flex min-h-0 flex-1 flex-col"
          tabs={[
            {
              id: 'requests',
              name: 'Requests',
              panel: (
                <Requests
                  isBusy={isSending}
                  onRun={(step) => {
                    showStage();
                    void send(step);
                  }}
                />
              ),
            },
            {
              id: 'call',
              name: 'Tools',
              panel: tools ? (
                <ToolList
                  tools={tools}
                  isBusy={isCalling}
                  onCall={(tool, input) => {
                    showStage();
                    void callTool(tool.name, input);
                  }}
                />
              ) : (
                <p className="text-muted">Asking the server…</p>
              ),
            },
            { id: 'ask', name: 'Chat', panel: <Chat sharedChat={sharedChat} onCall={showCall} /> },
          ]}
        />
      </div>
      <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
        {mode === 'requests' ? (
          <Window title="What goes over the wire" isBusy={isSending}>
            {problem && (
              <p role="alert" className="mb-4 text-danger">
                {problem}
              </p>
            )}
            {wire ? <WireView wire={wire} /> : <p className="px-6 py-24 text-center text-muted">{isSending ? 'Asking the server…' : 'Nothing was sent yet.'}</p>}
          </Window>
        ) : (
          <Window title="What the model gets" isBusy={isCalling}>
            {call ? (
              <CallView call={call} elapsed={elapsed} source={sources[call.toolName]} />
            ) : (
              <p className="px-6 py-24 text-center text-muted">{mode === 'call' ? 'Call a tool, and its answer shows up here.' : 'What the assistant asks the server shows up here.'}</p>
            )}
          </Window>
        )}
      </div>
    </div>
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
