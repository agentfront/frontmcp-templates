'use client';

import { useState, type ReactNode } from 'react';

import { addTool, chooseTools, sendScript, setLimits, ship } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'tool' | 'script' | 'choose' | 'limits';

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Cloudflare made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'tool',
    title: 'Add a tool',
    text: 'The model finds it by its description.',
    draw: addTool,
    note: (
      <>
        <Said>How much honey do we have?</Said>
        <p>
          The model searches for “honey”, finds <code className="font-mono text-sm">count_hives</code>, and calls it. The list of tools it reads first stays as short as
          before. The output schema matters here: a script needs to know what a tool answers.
        </p>
      </>
    ),
  },
  {
    id: 'script',
    title: 'See the script',
    text: 'JavaScript that calls your tools.',
    draw: sendScript,
    note: (
      <>
        <p>It makes 19 calls on the server and sends back four fields.</p>
        <p>
          To see what a model writes, ask an AI{' '}
          <a className={LINK} href="#script">
            in the workbench
          </a>{' '}
          and open the Script tab.
        </p>
      </>
    ),
  },
  {
    id: 'choose',
    title: 'Choose what it may call',
    text: 'Scripts read. They never act.',
    draw: chooseTools,
    note: (
      <p>
        A tool that changes something stays in the tool list, so the model calls it by name and your chat app can ask you first. A script that tries gets “Access denied”.
      </p>
    ),
  },
  {
    id: 'limits',
    title: 'Set the limits',
    text: 'Time, calls and steps.',
    draw: setLimits,
    note: (
      <>
        <p>Each script gets a fresh sandbox with no network, no files and no environment variables.</p>
        <p>
          This server is open to anyone. Before your tools read something private,{' '}
          <a className={LINK} href="https://frontmcp.dev/learn/authenticating-clients">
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
