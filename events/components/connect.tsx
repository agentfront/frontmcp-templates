'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';

import type { Mode } from '@/lib/harbour-view';

import { CopyButton } from './copy-button';
import { Tabs } from './tabs';

const NAME = 'harbour';

type AppId = 'chatgpt' | 'claude' | 'claude-code' | 'grok-build' | 'vscode';

export function Connect({ mode }: { mode: Mode }) {
  const [app, setApp] = useState<AppId>('chatgpt');
  const origin = useOrigin();
  const url = `${origin}/mcp`;
  const isLocal = /^http:\/\/(localhost|127\.)/.test(origin);
  const localNote = isLocal && <p className="mt-4 text-muted">This app can&apos;t reach a server on your computer. Deploy it first.</p>;
  const vscodeLink = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: NAME, type: 'http', url }))}`;

  return (
    <section id="connect" aria-labelledby="connect-title" className="page py-16 sm:py-24">
      <h2 id="connect-title" className="title">
        Ask in ChatGPT.
        <span className="block">Let the ship in here.</span>
      </h2>
      <p className="lead">
        Everybody uses the same address. The app opens a sign-in page, and {mode === 'private' ? 'one click there gives it the harbour of this browser.' : 'the password of the harbour lets it in.'}
      </p>
      <div className="mx-auto mt-10 max-w-3xl">
        <Snippet label="Copy the address" text={url} />
        <p className="mt-6 text-center text-pretty text-ink-2">
          <strong>ChatGPT gets the letters today.</strong> The other apps here get the tools: they can look at your ships, but they have to ask.
        </p>
        <Tabs<AppId>
          label="AI app"
          selected={app}
          onSelect={setApp}
          listClassName="mt-6 flex flex-wrap justify-center gap-2"
          tabClassName="min-h-11 rounded-full border border-line-strong px-4 font-semibold text-ink-2 hover:bg-raised aria-selected:border-accent aria-selected:bg-accent-soft aria-selected:text-accent-strong"
          panelClassName="card mt-5 p-5 sm:p-7"
          tabs={[
            {
              id: 'chatgpt',
              name: 'ChatGPT',
              panel: (
                <>
                  <Steps>
                    <li>On the web, open Plugins, press the plus button, and choose Add custom MCP server.</li>
                    <li>Give it a name, paste the address as the Server URL, and set authentication to OAuth.</li>
                    <li>Accept the notice, choose Create as a plugin, and install it. The sign-in page of this server opens. Press Connect.</li>
                    <li>Start a new chat, type @, pick it, and write: Tell me when the Aurora comes in.</li>
                    <li>Come back here, and let her in.</li>
                  </Steps>
                  <p className="mt-4 text-muted">
                    ChatGPT listens to events on the web and in its desktop app. Your workspace decides who may add a server.{' '}
                    <a className="link font-semibold" href="https://developers.openai.com/plugins/build/mcp-events">
                      How ChatGPT handles events
                    </a>
                  </p>
                  {localNote}
                </>
              ),
            },
            {
              id: 'claude',
              name: 'Claude',
              panel: (
                <>
                  <Steps>
                    <li>Open Connectors, press Add, and choose Add custom connector.</li>
                    <li>Paste the address and press Continue.</li>
                    <li>Press Add, then Connect. The sign-in page of this server opens. Press Connect there too.</li>
                  </Steps>
                  <p className="mt-4 text-muted">On Team and Enterprise plans, an owner adds it in the organization settings.</p>
                  {localNote}
                </>
              ),
            },
            {
              id: 'claude-code',
              name: 'Claude Code',
              panel: (
                <>
                  <Snippet label="Copy the command" text={`claude mcp add --transport http ${NAME} ${url}`} />
                  <p className="mt-4">
                    Then type <code className="font-mono text-sm">/mcp</code> in Claude Code, and sign in.
                  </p>
                </>
              ),
            },
            {
              id: 'grok-build',
              name: 'Grok Build (Cursor)',
              panel: (
                <>
                  <p>
                    Add this to <code className="font-mono text-sm">.cursor/mcp.json</code> in your project:
                  </p>
                  <Snippet label="Copy the settings" text={JSON.stringify({ mcpServers: { [NAME]: { url } } }, null, 2)} />
                </>
              ),
            },
            {
              id: 'vscode',
              name: 'VS Code',
              panel: (
                <>
                  <a className="button-plain" href={vscodeLink}>
                    Add to VS Code
                  </a>
                  <p className="mt-4">
                    Or add this to <code className="font-mono text-sm">.vscode/mcp.json</code> in your project:
                  </p>
                  <Snippet label="Copy the settings" text={JSON.stringify({ servers: { [NAME]: { type: 'http', url } } }, null, 2)} />
                </>
              ),
            },
          ]}
        />
      </div>
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="grid max-w-prose list-decimal gap-2 pl-5 marker:text-muted">{children}</ol>;
}

function Snippet({ text, label }: { text: string; label: string }) {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-raised py-2 pr-2 pl-5">
      <pre className="min-w-0 flex-1 self-center font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">{text}</pre>
      <CopyButton text={text} label={label} />
    </div>
  );
}

const DEPLOYED_HOST = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

function useOrigin(): string {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => `https://${DEPLOYED_HOST ?? 'your-app.vercel.app'}`,
  );
}
