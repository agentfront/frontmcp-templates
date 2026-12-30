'use client';

import { useEffect, useRef, useState } from 'react';

import { connectFromBrowser } from '@/lib/browser-client';
import type { Holder } from '@/lib/house-view';
import { ask, useMyHouse } from '@/lib/my-house';
import type { SourceFile } from '@/lib/source';
import { describeTool, startCall, type ToolCall, type ToolInfo } from '@/lib/tool-info';
import { useHolder } from '@/lib/use-holder';
import { useSeen } from '@/lib/use-seen';

import { Chat } from './chat';
import { PersonSwitch } from './person-switch';
import { SignInFirst } from './sign-in-first';
import { CallView, Window } from './stage';
import { Tabs } from './tabs';
import { ToolList } from './tool-list';

type Mode = 'call' | 'ask';

interface WorkbenchProps {
  sources: Record<string, SourceFile>;
  sharedChat: boolean;
}

/** Every tool that one person may use, and an assistant that has their key. */
export function Workbench(props: WorkbenchProps) {
  const { view } = useMyHouse();
  const [holder, pick] = useHolder();
  const name = view?.people.find((person) => person.holder === holder)?.name;
  const isSignedOut = view?.mode === 'provider' && !name;

  return (
    <section id="you" aria-labelledby="you-title" className="border-t border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="you-title" className="title">
          {view?.mode === 'provider' ? 'Now use your key.' : 'Be one of them.'}
          <span className="block">Ask what you like.</span>
        </h2>
        <p className="lead">Call the tools yourself, or let an assistant do it. Both only see what the key of this person opens.</p>
        {view?.missing ? (
          <p className="card mx-auto mt-12 max-w-xl p-8 text-center text-muted">This part works as soon as people can sign in.</p>
        ) : isSignedOut ? (
          <div className="mt-12">
            <SignInFirst>The tools and the chat need your key.</SignInFirst>
          </div>
        ) : (
          <Bench {...props} holder={holder} onPick={pick} />
        )}
      </div>
    </section>
  );
}

function Bench({ sources, sharedChat, holder, onPick }: WorkbenchProps & { holder: Holder; onPick: (holder: Holder) => void }) {
  const [mode, setMode] = useState<Mode>('call');
  const [list, setList] = useState<{ holder: Holder; tools: ToolInfo[] }>();
  const [call, setCall] = useState<ToolCall>();
  const [elapsed, setElapsed] = useState<number>();
  const latestCallId = useRef<string>(undefined);
  const stage = useRef<HTMLDivElement>(null);
  const isCalling = call?.state === 'input-available';
  const { view, state } = useMyHouse();
  const isReady = useSeen(stage) && state === 'open';

  useEffect(() => {
    if (!isReady) return;
    let isGone = false;
    setCall(undefined);
    ask(holder, 'tools/list')
      .then(({ answer }) => (answer.result?.tools ?? []) as Parameters<typeof describeTool>[0][])
      .then((tools) => {
        if (isGone) return;
        setList({ holder, tools: tools.map(describeTool) });
        // Opens on a real answer instead of an empty window
        void callTool('get_my_mail', {});
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!isGone) setList({ holder, tools: [] });
      });
    return () => {
      isGone = true;
    };
  }, [holder, isReady]);

  function showCall(shown: ToolCall, milliseconds?: number) {
    latestCallId.current = shown.toolCallId;
    setCall(shown);
    setElapsed(milliseconds);
  }

  async function callTool(toolName: string, input: Record<string, unknown>) {
    const pending = startCall(toolName, input);
    showCall(pending);
    const { finished, milliseconds } = await runCall(holder, pending, input);
    if (latestCallId.current === pending.toolCallId) showCall(finished, milliseconds);
  }

  function callFromForm(tool: ToolInfo, input: Record<string, unknown>) {
    stage.current?.scrollIntoView({ block: 'nearest' });
    void callTool(tool.name, input);
  }

  return (
    <div className="mt-12 grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <div className="card relative z-10 flex min-w-0 flex-col p-4 sm:p-6 lg:mt-10 lg:-mr-10">
        {view?.mode === 'demo' && <PersonSwitch label="Ask as" holder={holder} onPick={onPick} className="mb-4" />}
        <Tabs<Mode>
          label="How to use the server"
          selected={mode}
          onSelect={setMode}
          listClassName="mb-4 grid grid-cols-2 gap-1 rounded-full bg-raised p-1"
          tabClassName="min-h-11 rounded-full px-1 font-semibold text-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
          panelClassName="not-hidden:flex min-h-0 flex-1 flex-col"
          tabs={[
            {
              id: 'call',
              name: 'Tools',
              panel: list?.holder === holder ? <ToolList key={holder} tools={list.tools} isBusy={isCalling} onCall={callFromForm} /> : <p className="text-muted">Asking the server…</p>,
            },
            { id: 'ask', name: 'Chat', panel: <Chat holder={holder} sharedChat={sharedChat} onCall={showCall} /> },
          ]}
        />
      </div>
      <div ref={stage} className="glow-panel min-w-0 p-3.5 sm:p-8 max-lg:mt-4 lg:py-10 lg:pr-10 lg:pl-20">
        <Window title="What the model gets" isBusy={isCalling}>
          {call ? (
            <CallView call={call} elapsed={elapsed} source={sources[call.toolName]} />
          ) : (
            <p className="px-6 py-24 text-center text-muted">{mode === 'call' ? 'Call a tool, and its answer shows up here.' : 'What the assistant asks the server shows up here.'}</p>
          )}
        </Window>
      </div>
    </div>
  );
}

async function runCall(holder: Holder, call: ToolCall, input: Record<string, unknown>): Promise<{ finished: ToolCall; milliseconds?: number }> {
  const { type, toolName, toolCallId } = call;
  const base = { type, toolName, toolCallId, input };
  try {
    const client = await connectFromBrowser(holder);
    const startedAt = performance.now();
    const output = await client.callTool({ name: toolName, arguments: input });
    return { finished: { ...base, state: 'output-available', output }, milliseconds: performance.now() - startedAt };
  } catch (error) {
    console.error(error);
    const errorText = 'The server did not answer. Check that it runs, then call the tool again.';
    return { finished: { ...base, state: 'output-error', errorText } };
  }
}
