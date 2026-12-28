'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';

import { CopyButton } from './copy-button';
import { Tabs } from './tabs';

const NAME = 'frontmcp-starter';

type AppId = 'chatgpt' | 'claude' | 'claude-code' | 'grok-build' | 'vscode';

export function Connect() {
  const [app, setApp] = useState<AppId>('chatgpt');
  const origin = useOrigin();
  const url = `${origin}/mcp`;
  const isLocal = /^http:\/\/(localhost|127\.)/.test(origin);
  const localNote = isLocal && <p className="mt-4 text-muted">This app can&apos;t reach a server on your computer. Deploy it first.</p>;
  const vscodeLink = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: NAME, type: 'http', url }))}`;

  return (
    <section aria-labelledby="connect" className="grid gap-x-12 gap-y-6 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:py-14">
      <div>
        <h2 id="connect" className="text-2xl font-bold tracking-tight">
          Use it in your AI app
        </h2>
        <p className="mt-2 max-w-prose text-muted">Every app needs the same address. It works without an account or a key.</p>
        <Snippet label="Copy the address" text={url} />
      </div>
      <div className="min-w-0">
        <Tabs<AppId>
          label="AI app"
          selected={app}
          onSelect={setApp}
          listClassName="flex flex-wrap gap-x-6 border-b border-line"
          tabClassName="min-h-11 border-b-2 border-transparent font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
          panelClassName="pt-5"
          tabs={[
            {
              id: 'chatgpt',
              name: 'ChatGPT',
              panel: (
                <>
                  <Steps>
                    <li>On the web, open Plugins, press the plus button, and choose Add custom MCP server.</li>
                    <li>Give it a name, paste the address as the Server URL, and set authentication to No authentication.</li>
                    <li>Accept the notice, choose Create as a plugin, and install it.</li>
                    <li>Start a new chat, type @, and pick it.</li>
                  </Steps>
                  <p className="mt-4 text-muted">ChatGPT offers this on Business, Enterprise and Edu workspaces.</p>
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
                    <li>Set the sign-in method to No sign-in, and press Add.</li>
                  </Steps>
                  <p className="mt-4 text-muted">On Team and Enterprise plans, an owner adds it in the organization settings.</p>
                  {localNote}
                </>
              ),
            },
            {
              id: 'claude-code',
              name: 'Claude Code',
              panel: <Snippet label="Copy the command" text={`claude mcp add --transport http ${NAME} ${url}`} />,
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
    <div className="mt-4 flex items-start gap-3 rounded-lg bg-raised p-3 pl-4">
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
