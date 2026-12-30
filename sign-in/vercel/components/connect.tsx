'use client';

import { useState, type ReactNode } from 'react';

import { CopyButton } from './copy-button';
import { Tabs } from './tabs';

const NAME = 'house';

type AppId = 'chatgpt' | 'claude' | 'claude-code' | 'grok-build' | 'vscode';

interface ConnectProps {
  /** The address of this site, as the server knows it. */
  origin: string;
  isDemo: boolean;
}

export function Connect({ origin, isDemo }: ConnectProps) {
  const [app, setApp] = useState<AppId>('chatgpt');
  const question = 'What’s in my mailbox?';
  const url = `${origin}/mcp`;
  const signInStep = isDemo ? 'Choose who you are.' : 'Sign in, and approve the app.';
  const isLocal = /^http:\/\/(localhost|127\.)/.test(origin);
  const localNote = isLocal && <p className="mt-4 text-muted">This app can&apos;t reach a server on your computer. Deploy it first.</p>;
  const vscodeLink = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: NAME, type: 'http', url }))}`;

  return (
    <section id="connect" aria-labelledby="connect-title" className="page py-16 sm:py-24">
      <h2 id="connect-title" className="title">
        Now sign in
        <span className="block">from ChatGPT or Claude</span>
      </h2>
      <p className="lead">
        Everybody uses the same address. The app opens a sign-in page, {isDemo ? 'you choose who you are, and the app gets a key for that person.' : 'you sign in at your provider, and the app gets a key for you.'}
      </p>
      <div className="mx-auto mt-10 max-w-3xl">
        <Snippet label="Copy the address" text={url} />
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
                    <li>Accept the notice, choose Create as a plugin, and install it. The sign-in page of this server opens. {signInStep}</li>
                    <li>Start a new chat, type @, pick it, and write: {question}</li>
                  </Steps>
                  <p className="mt-4 text-muted">Your workspace decides who may add a server.</p>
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
                    <li>Press Add, then Connect. The sign-in page of this server opens. {signInStep}</li>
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
