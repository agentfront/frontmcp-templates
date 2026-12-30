'use client';

import { useState, type ReactNode } from 'react';

import { addKey, addTool, choose, ship, yourApi } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

type StepId = 'run' | 'api' | 'choose' | 'key' | 'tool';

const LINK = 'font-semibold text-accent underline underline-offset-4';

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Vercel made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'api',
    title: 'Point it at your API',
    text: 'Its OpenAPI file and its address.',
    draw: yourApi,
    note: 'The server is built from openapi.json when it starts. On Vercel, add API_URL under Settings, then delete the sample in app/api/hotel, and the story in components/story with its two lines in app/page.tsx.',
  },
  {
    id: 'choose',
    title: 'Choose the operations',
    text: 'Name them, and say when to use them.',
    draw: choose,
    note: (
      <>
        <Said>Book the attic for Friday</Said>
        <Answered>The attic is €90 for Friday night. Shall I book it?</Answered>
      </>
    ),
  },
  {
    id: 'key',
    title: 'Add the key',
    text: 'It stays on the server.',
    draw: addKey,
    note: (
      <>
        <p>Without it, the adapter refuses an operation that needs a key, and sends nothing to your API.</p>
        <p>
          This server is open to anyone. Before you give it a key that matters,{' '}
          <a className={LINK} href="https://frontmcp.dev/learn/authenticating-clients">
            add sign-in
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: 'tool',
    title: 'Add a tool of your own',
    text: 'For what the API does not know.',
    draw: addTool,
    note: (
      <>
        <Said>Where can I eat tonight?</Said>
        <Answered>The fish bar on the pier is 3 minutes away.</Answered>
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

function Answered({ children }: { children: ReactNode }) {
  return <div className="grid justify-items-start gap-2">{children}</div>;
}
