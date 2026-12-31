'use client';

import { useState, type ReactNode } from 'react';

import { addTool, changeLimit, setPassword, ship, tellSomeone } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'limit' | 'tool' | 'tell' | 'password';

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Cloudflare made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'limit',
    title: 'Change the limit',
    text: 'What the AI may do alone.',
    draw: changeLimit,
    note: (
      <p>
        The limit counts for the whole ticket, not for one call. After €30, only €20 are left that need no person. Set it to 0, and every refund waits.
      </p>
    ),
  },
  {
    id: 'tool',
    title: 'Hold another tool',
    text: 'It waits at the same signal.',
    draw: addTool,
    note: (
      <>
        <Said>Cancel our trip to Old Bridge, please.</Said>
        <p>
          The tool asks the desk before it does anything. <code className="font-mono text-sm">paid</code> comes back once, so what you put there runs once.
        </p>
      </>
    ),
  },
  {
    id: 'tell',
    title: 'Tell a person',
    text: 'By e-mail or in Slack.',
    draw: tellSomeone,
    note: <p>Send the link, never a button that says yes by itself. Who opens the link still needs the password, so a forwarded message approves nothing.</p>,
  },
  {
    id: 'password',
    title: 'Choose who decides',
    text: 'One desk, behind a password.',
    draw: setPassword,
    note: (
      <>
        <p>
          With a password there is one desk, and the MCP server is at <code className="font-mono text-sm">/mcp</code>. Without one, every visitor of the page gets a desk of
          their own, as here.
        </p>
        <p>
          Anyone who has the address can still ask, and small refunds are paid at once. Before real money,{' '}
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
