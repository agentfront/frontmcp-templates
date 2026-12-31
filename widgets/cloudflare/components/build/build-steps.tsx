'use client';

import { useState, type ReactNode } from 'react';

import { addParts, answerInWords, answerWithPage, askServer, changePage, ownWidget, ship } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'words' | 'page' | 'look' | 'ask' | 'own' | 'parts';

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
    id: 'words',
    title: 'The first tool answers in words',
    text: 'One file, and one answer.',
    draw: answerInWords,
    note: (
      <p>
        The model reads the answer and says it in its own words. That is right for most tools: three shows are easy to say, and 80 seats are not.
      </p>
    ),
  },
  {
    id: 'page',
    title: 'The second one sends a page',
    text: 'The same, plus a ui block.',
    draw: answerWithPage,
    note: (
      <>
        <p>
          <Mono>ui.template.file</Mono> is the React file. <Mono>npm run build</Mono> makes a page of it, and the answer of each call only carries the data.
        </p>
        <p>
          Keep <Mono>summary</Mono> useful: it is all that an app without widgets shows, and all that the model knows about the seats.
        </p>
      </>
    ),
  },
  {
    id: 'look',
    title: 'Change the page',
    text: 'One React file, and its styles.',
    draw: changePage,
    note: (
      <>
        <p>
          While <Mono>npm run dev</Mono> runs, save a change and reload. The colors are at the top of <Mono>seat-map.styles.ts</Mono>.
        </p>
        <p>
          <Mono>useCallTool</Mono> asks the server, and <Mono>useUpdateModelContext</Mono> tells the model what the person did. Test with the keyboard too: the arrow keys go from seat to seat.
        </p>
      </>
    ),
  },
  {
    id: 'ask',
    title: 'Let the page ask',
    text: 'The server decides, every time.',
    draw: askServer,
    note: (
      <>
        <p>
          <Mono>{"visibility: ['app']"}</Mono> keeps a tool from the model. The app does that, not the server, so the tool must be safe whoever calls it.
        </p>
        <p>
          <Mono>theater/box-office.ts</Mono> checks everything that a page sends. How many seats and how long is in <Mono>RULES</Mono>.
        </p>
      </>
    ),
  },
  {
    id: 'own',
    title: 'Add a widget of your own',
    text: 'A poster in three small files.',
    draw: ownWidget,
    note: (
      <p>
        Save both files, add the tool to the list, and it shows up on this page. Call <Mono>show_poster</Mono> there, and see the poster in the chat.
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
