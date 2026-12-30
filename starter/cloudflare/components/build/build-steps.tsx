'use client';

import { useState, type ReactNode } from 'react';

import { addTool, drawAnswer, plugIn, ship, wrapApi } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

type StepId = 'run' | 'first' | 'second' | 'plugin' | 'adapter';

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Cloudflare made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'first',
    title: 'Write your first tool',
    text: 'One file: a name, an input, an answer.',
    draw: addTool,
    note: (
      <>
        <Said>Cancel order 1044</Said>
        <Answered>Order 1044 is cancelled. Maya gets the money back.</Answered>
      </>
    ),
  },
  {
    id: 'second',
    title: 'Write your second tool',
    text: 'This one draws its answer in the chat.',
    draw: drawAnswer,
    note: (
      <>
        <Said>How are the orders doing?</Said>
        <Answered>
          <Bar width={1}>Ordered: 1</Bar>
          <Bar width={1}>Packed: 1</Bar>
          <Bar width={2}>Shipped: 2</Bar>
          <Bar width={1}>Delivered: 1</Bar>
        </Answered>
      </>
    ),
  },
  {
    id: 'plugin',
    title: 'Add a plugin',
    text: 'A cache for repeated questions, for example.',
    draw: plugIn,
    note: 'Every visitor gets the same cached answer here. Leave keyByIdentity out once people sign in, so each keeps their own.',
  },
  {
    id: 'adapter',
    title: 'Add an adapter',
    text: 'It turns an API you have into tools.',
    draw: wrapApi,
    note: (
      <>
        <p>Give it the address of an OpenAPI file. Each operation in it becomes a tool.</p>
        <p>
          This server is open to anyone. Before you give it a key that matters,{' '}
          <a className="font-semibold text-accent underline underline-offset-4" href="https://frontmcp.dev/learn/authenticating-clients">
            add sign-in
          </a>
          .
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

function Answered({ children }: { children: ReactNode }) {
  return <div className="grid justify-items-start gap-2">{children}</div>;
}

function Bar({ width, children }: { width: number; children: ReactNode }) {
  return (
    <p className="rounded-lg bg-accent px-3.5 py-1.5 text-on-accent" style={{ minWidth: width * 90 }}>
      {children}
    </p>
  );
}
