'use client';

import { useState, type ReactNode } from 'react';

import { addParts, changeLine, measure, ownRecipe, serveRecipes, ship, showBread } from '@/art/steps';
import type { SourceFile } from '@/lib/source';

import { CodeFile } from '../code-file';
import { Tabs } from '../tabs';

const LINK = 'font-semibold text-accent underline underline-offset-4';

type StepId = 'run' | 'change' | 'own' | 'serve' | 'show' | 'measure' | 'parts';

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
    id: 'change',
    title: 'Change the recipe',
    text: 'One line in a Markdown file.',
    draw: changeLine,
    note: (
      <>
        <p>
          Open <Mono>skills/bake-croissants/SKILL.md</Mono> and change step 5 to <b>180, for 20 minutes</b>. Start the server again, or push it. The next chat bakes darker croissants, in every app.
        </p>
        <p>
          The digest of the file changes with it. An app that asked the person before it used the recipe may ask again, because this is not the text they said yes to.
        </p>
        <p>A recipe steers a model. So review a change to it like a change to code.</p>
      </>
    ),
  },
  {
    id: 'own',
    title: 'Add a recipe of your own',
    text: 'One folder, and nothing else.',
    draw: ownRecipe,
    note: (
      <>
        <p>
          Save this file and start the server again. The folder is the name of the recipe, and <Mono>open_recipe</Mono> lists it by itself. Then ask for a white bread.
        </p>
        <p>
          The description decides if a model opens the recipe. Say what it is for, and when to read it. Put what is only needed sometimes on a second page, in <Mono>references/</Mono>.
        </p>
        <p>One fact that every call needs is better off in the description of the tool. A skill is for an order of steps, or for a page of facts.</p>
      </>
    ),
  },
  {
    id: 'serve',
    title: 'Hand out the recipes',
    text: 'For apps that know skills, and others.',
    draw: serveRecipes,
    note: (
      <p>
        <Mono>skillDir</Mono> turns a folder into a skill of the server, which serves it with <Mono>skills/list</Mono> and at <Mono>skill://</Mono> addresses. <Mono>open_recipe</Mono> gives the same pages to apps that only know tools.
      </p>
    ),
  },
  {
    id: 'show',
    title: 'Show the bread',
    text: 'A small page in the chat.',
    draw: showBread,
    note: (
      <p>
        <Mono>ui.template</Mono> is a function that returns HTML, so there is no React and no build for it. <Mono>html</Mono> makes text harmless. Use <Mono>trustedHtml</Mono> only for what you drew yourself.
      </p>
    ),
  },
  {
    id: 'measure',
    title: 'Measure if it works',
    text: 'The same chats, without it and with it.',
    draw: measure,
    note: (
      <>
        <p>
          The chats run on your key and cost a little. Put the key of one provider in <Mono>.env.local</Mono>, which git leaves out: <Mono>ANTHROPIC_API_KEY</Mono>, <Mono>OPENAI_API_KEY</Mono>, <Mono>GOOGLE_GENERATIVE_AI_API_KEY</Mono> or <Mono>OPENROUTER_API_KEY</Mono>.
        </p>
        <p>
          With <Mono>--save</Mono>, your chats take the place of ours on this page.
        </p>
      </>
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
