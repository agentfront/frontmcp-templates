'use client';

import { useState, type ReactNode } from 'react';

import { addTool, askProvider, hideTool, listPeople, ship, useKey } from '@/art/steps';
import { REPOSITORY } from '@/lib/site';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'who' | 'rule' | 'tool' | 'people' | 'provider';

const Mono = ({ children }: { children: string }) => <code className="font-mono text-sm">{children}</code>;

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Cloudflare made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'who',
    title: 'Know who asks',
    text: 'It is never an argument.',
    draw: useKey,
    note: (
      <>
        <Said>What’s in my mailbox?</Said>
        <p>
          The tool has no input, so a model can’t fill in somebody else. <Mono>this.resident</Mono> comes from the key, and <Mono>whoAsks</Mono> is the only place that decides it.
        </p>
      </>
    ),
  },
  {
    id: 'rule',
    title: 'Hide a tool',
    text: 'One line, and others don’t see it.',
    draw: hideTool,
    note: (
      <>
        <p>
          <Mono>authorities</Mono> says who may use a tool. Everybody else doesn’t find it in the list, and a call gets the same answer as a tool that does not exist.
        </p>
        <p>
          Who has which role comes from <Mono>rolesOf</Mono> in <Mono>mcp/server.ts</Mono>, and that asks <Mono>whoAsks</Mono> too.{' '}
          <a className={LINK} href="https://frontmcp.dev/learn/authorizing-calls">
            Who may call what
          </a>
        </p>
      </>
    ),
  },
  {
    id: 'tool',
    title: 'Add a tool',
    text: 'It knows who asks, too.',
    draw: addTool,
    note: (
      <p>
        Extend <Mono>HouseTool</Mono>, and use <Mono>this.resident</Mono>. Let the model choose a day, a shelf or a search word. Never let it choose a person.
      </p>
    ),
  },
  {
    id: 'people',
    title: 'List your people',
    text: 'Who lives where, by address.',
    draw: listPeople,
    note: (
      <p>
        This list counts as soon as you use a real provider. Somebody who is not on it may sign in, and gets a friendly answer without any data. In a bigger app, look people up in your database in <Mono>whoAsks</Mono>.
      </p>
    ),
  },
  {
    id: 'provider',
    title: 'Use your own sign-in',
    text: 'Three settings, and the demo is gone.',
    draw: askProvider,
    note: (
      <>
        <p>
          It works with a provider that speaks OpenID Connect and publishes its settings under <Mono>/.well-known/</Mono>. We tested it with a made-up one, not with a real provider yet.
        </p>
        <p>
          With only one or two of the three settings, nobody gets in. The demo does not come back by accident.{' '}
          <a className={LINK} href={`${REPOSITORY}#use-your-own-sign-in`}>
            Use your own sign-in
          </a>
        </p>
      </>
    ),
  },
];

export function BuildSteps({ files }: { files: Record<StepId, SourceFile[]> }) {
  const [step, setStep] = useState<StepId>('run');

  return (
    <div className="mt-12 grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      <Tabs<StepId>
        label="Steps"
        orientation="vertical"
        selected={step}
        onSelect={setStep}
        listClassName="flex flex-wrap gap-2 lg:grid lg:gap-2.5"
        tabClassName="step-tab min-h-11 rounded-full border border-line-strong bg-surface px-4 text-left hover:border-accent aria-selected:border-accent max-lg:aria-selected:bg-accent-soft lg:grid lg:grid-cols-[92px_minmax(0,1fr)] lg:items-center lg:gap-3 lg:rounded-2xl lg:border-line lg:py-2 lg:pl-2 lg:aria-selected:shadow-card"
        panelClassName="glow-panel min-w-0 p-3 sm:p-6 lg:col-start-2 lg:row-start-1 lg:p-8"
        tabs={STEPS.map(({ id, title, text, draw, note }, index) => ({
          id,
          name: (
            <>
              <svg className="art h-16 w-full max-lg:hidden" viewBox="-160 -128 320 236" aria-hidden="true" dangerouslySetInnerHTML={{ __html: draw() }} />
              <span>
                <span className="block font-semibold lg:font-bold">
                  {index + 1}. {title}
                </span>
                <span className="text-[15px] leading-snug text-muted max-lg:sr-only lg:block">{text}</span>
              </span>
            </>
          ),
          panel: (
            <>
              <div className="card divide-y divide-line overflow-hidden">
                {files[id].map((file) => (
                  <CodeFile key={file.path} {...file} />
                ))}
              </div>
              <div className="card mt-4 grid gap-2.5 p-4 sm:p-5">{note}</div>
            </>
          ),
        }))}
      />
    </div>
  );
}

function Said({ children }: { children: ReactNode }) {
  return <p className="justify-self-end rounded-[18px] rounded-br-sm bg-accent px-4 py-2 text-on-accent">{children}</p>;
}
