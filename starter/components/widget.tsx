'use client';

import { readMCPAppResource } from '@ai-sdk/mcp';
import { MCPAppRenderer, type MCPAppMetadata, type MCPAppResource } from '@ai-sdk/react';
import { useMemo, useState, useSyncExternalStore } from 'react';

import { connectFromBrowser } from '@/lib/mcp-client';
import type { ToolCall } from '@/lib/tool-info';

const pages = new Map<string, Promise<MCPAppResource>>();

function loadPage({ resourceUri }: MCPAppMetadata): Promise<MCPAppResource> {
  let page = pages.get(resourceUri);
  if (!page) {
    page = connectFromBrowser().then((client) => readMCPAppResource({ client, uri: resourceUri }));
    page.catch(() => pages.delete(resourceUri));
    pages.set(resourceUri, page);
  }
  return page;
}

/** Draws a tool's widget as Claude and ChatGPT do: its page comes from the server, and runs in a locked frame. */
export function Widget({ call }: { call: ToolCall }) {
  const [height, setHeight] = useState(212);
  const isDark = useIsDark();
  const hostContext = useMemo(() => ({ theme: isDark ? ('dark' as const) : ('light' as const) }), [isDark]);
  const handlers = useMemo(
    () => ({
      onSizeChange: (size: { height?: number }) => {
        if (size.height) setHeight(Math.min(Math.ceil(size.height), 900));
      },
    }),
    [],
  );

  return (
    <div className="appear mx-auto w-full max-w-2xl overflow-hidden rounded-xl bg-surface text-ink">
      <MCPAppRenderer
        part={call}
        loadResource={loadPage}
        handlers={handlers}
        hostContext={hostContext}
        fallback={<PlaceholderLines />}
        sandbox={{
          url: '/widget-sandbox.html',
          title: `Widget of ${call.toolName}`,
          innerSandbox: 'allow-scripts',
          className: 'block w-full',
          style: { height, border: 0, colorScheme: isDark ? 'dark' : 'light' },
        }}
      />
    </div>
  );
}

export function WidgetPlaceholder() {
  return (
    <div className="mx-auto w-full max-w-2xl rounded-xl bg-surface">
      <PlaceholderLines />
    </div>
  );
}

function PlaceholderLines() {
  return (
    <div className="grid h-[212px] content-start gap-4 p-5" aria-hidden="true">
      <div className="h-6 w-32 rounded bg-raised" />
      <div className="h-5 w-56 rounded bg-raised" />
      <div className="mt-1 h-8 w-44 rounded bg-raised" />
      <div className="mt-3 h-4 w-full rounded bg-raised" />
    </div>
  );
}

const DARK = '(prefers-color-scheme: dark)';

function subscribeToTheme(onChange: () => void) {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribeToTheme,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
}
