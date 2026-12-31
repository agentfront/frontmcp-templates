'use client';

import { useState, type ReactNode } from 'react';

import { addParts, answerAtOnce, askPerson, ownTask, ship, showPicture, workInSteps } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'start' | 'work' | 'show' | 'ask' | 'own' | 'parts';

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
    id: 'start',
    title: 'Start it, and answer',
    text: 'The tool does not do the work.',
    draw: answerAtOnce,
    note: (
      <>
        <p>
          <Mono>startPicture</Mono> hands the work to the engine and comes back at once. The answer has an id, and says when to ask again.
        </p>
        <p>
          The id is the only key to the picture. It is random, no tool lists it, and the engine only gets a hash of it.
        </p>
      </>
    ),
  },
  {
    id: 'work',
    title: 'Write the work as steps',
    text: 'One function, and it may take days.',
    draw: workInSteps,
    note: (
      <>
        <p>
          <Mono>run</Mono> is the plan, and <Mono>step.do</Mono> does the work. What a step returns is kept, so after a crash the plan goes on behind the last step that was done.
        </p>
        <p>A step can run twice: it may fail right before its end. So write steps that do no harm the second time.</p>
      </>
    ),
  },
  {
    id: 'show',
    title: 'Show how far it is',
    text: 'In words, and as a page.',
    draw: showPicture,
    note: (
      <>
        <p>
          The model calls <Mono>get_picture</Mono> once. After that, the page in the chat asks <Mono>watch_picture</Mono> by itself, and the model has nothing to do.
        </p>
        <p>
          The page stops when the work is over, when nobody looks at it, and when the server fails again and again. A tool with <Mono>{"visibility: ['app']"}</Mono> is only for the page.
        </p>
      </>
    ),
  },
  {
    id: 'ask',
    title: 'Ask a person in the middle',
    text: 'It waits, and no server runs.',
    draw: askPerson,
    note: (
      <p>
        In the workflow, <Mono>step.waitForEvent</Mono> waits for 10 minutes at most. The answer goes to the Durable Object of the picture, and <Mono>sendEvent</Mono> wakes the work up. A second answer, or a late one, finds nothing to change.
      </p>
    ),
  },
  {
    id: 'own',
    title: 'Add a long task of your own',
    text: 'One workflow and two tools.',
    draw: ownTask,
    note: (
      <p>
        Save both files, add the tools and the workflow, and they show up on this page. Call <Mono>start_report</Mono>, and half a minute later <Mono>get_report</Mono>.
      </p>
    ),
  },
  {
    id: 'parts',
    title: 'Add plugins and adapters',
    text: 'Both go into mcp/server.ts.',
    draw: addParts,
    note: (
      <p>
        A plugin adds something to tools you have, and an adapter makes tools out of an API. All of them are below. Before you give an adapter a key that matters,{' '}
        <a className={LINK} href="https://frontmcp.dev/learn/authenticating-clients">
          add sign-in
        </a>
        .
      </p>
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
