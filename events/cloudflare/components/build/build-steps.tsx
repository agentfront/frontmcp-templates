'use client';

import { useState, type ReactNode } from 'react';

import { buildInbox, chooseReaders, declareEvent, publishEvent, setPassword, ship } from '@/art/steps';
import { REPOSITORY } from '@/lib/site';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'event' | 'publish' | 'readers' | 'inbox' | 'password';

const STEPS: { id: StepId; title: string; text: string; draw: () => string; note: ReactNode }[] = [
  {
    id: 'run',
    title: 'Run it',
    text: 'Get the code and start it.',
    draw: ship,
    note: 'Deployed with the button above? Then clone the repository Cloudflare made for you, and run npm install. Every push to it goes live.',
  },
  {
    id: 'event',
    title: 'Declare an event',
    text: 'What can happen, and what to say.',
    draw: declareEvent,
    note: (
      <>
        <Said>Tell me when my parcel leaves.</Said>
        <p>
          The description helps the model to pick the event. <code className="font-mono text-sm">inputSchema</code> is what a person may ask for,{' '}
          <code className="font-mono text-sm">payloadSchema</code> is what the letter says. A model reads the letter, so send ids and a few facts, never text a stranger wrote.
        </p>
      </>
    ),
  },
  {
    id: 'publish',
    title: 'Say that it happened',
    text: 'One signed request, from anywhere.',
    draw: publishEvent,
    note: (
      <>
        <p>
          The button on this page does the same. The answer says how many letters it made. Inside a tool, <code className="font-mono text-sm">this.events.publish()</code> is enough, without a
          request.
        </p>
        <p>
          A Worker does nothing between two requests, so a letter that nobody took is sent again only when something else is published. If that is too rare in your app, a cron trigger helps.{' '}
          <a className={LINK} href={`${REPOSITORY}#when-nobody-takes-a-letter`}>
            When nobody takes a letter
          </a>
        </p>
      </>
    ),
  },
  {
    id: 'readers',
    title: 'Choose who is told',
    text: 'The right people, and nobody else.',
    draw: chooseReaders,
    note: (
      <p>
        First <code className="font-mono text-sm">audience</code> decides, with the <code className="font-mono text-sm">sub</code> from the sign-in. Then <code className="font-mono text-sm">match()</code>{' '}
        is asked for each of their subscriptions. Leave <code className="font-mono text-sm">audience</code> out only for news that everybody may read.
      </p>
    ),
  },
  {
    id: 'inbox',
    title: 'Tell a person',
    text: 'An inbox that writes to Slack.',
    draw: buildInbox,
    note: <p>ChatGPT has an inbox of its own. This is for an app of yours: it checks the seal, the date and the id, answers the first check of the address, and then does what you want.</p>,
  },
  {
    id: 'password',
    title: 'Close the door',
    text: 'One harbor, behind a password.',
    draw: setPassword,
    note: (
      <>
        <p>With a password there is one harbor, and everybody who connects an AI app has to type it. Without one, every visitor of the page gets a harbor of their own, as here.</p>
        <p>
          For real people, use the sign-in you have already.{' '}
          <a className={LINK} href="https://frontmcp.dev/learn/authenticating-clients">
            How clients sign in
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
