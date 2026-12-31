'use client';

import type { AppBridge } from '@modelcontextprotocol/ext-apps/app-bridge';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { ToolCall } from '@/lib/tool-info';
import { hostWidget } from '@/lib/widget-host';

const LOWEST = 120;
const HIGHEST = 700;

/** Shows a tool's page as an AI app does: it comes from the server, and runs in a locked frame. A new call gets a new one, as in a chat. */
export const WidgetFrame = ({ call }: { call: ToolCall }) => <Frame key={call.toolCallId} call={call} />;

function Frame({ call }: { call: ToolCall }) {
  const [height, setHeight] = useState(330);
  const [problem, setProblem] = useState(false);
  const isDark = useIsDark();
  const frame = useRef<HTMLIFrameElement>(null);
  const bridge = useRef<AppBridge>(undefined);
  const context = { theme: isDark ? ('dark' as const) : ('light' as const), displayMode: 'inline' as const };

  useEffect(() => {
    let isGone = false;
    hostWidget(frame.current!, call, context, (wanted) => setHeight(Math.min(Math.max(Math.ceil(wanted), LOWEST), HIGHEST)))
      .then((opened) => {
        if (isGone) return void opened.close();
        bridge.current = opened;
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!isGone) setProblem(true);
      });
    return () => {
      isGone = true;
      void bridge.current?.close();
    };
    // One frame shows one call. The colors change below
  }, []);

  useEffect(() => bridge.current?.setHostContext(context), [isDark]);

  if (problem) return <p role="alert" className="p-5 text-danger">The page of this tool did not arrive. Reload to try again.</p>;
  return <iframe ref={frame} title="Bread" sandbox="allow-scripts" className="block w-full border-0" style={{ height, colorScheme: context.theme }} />;
}

const DARK = '(prefers-color-scheme: dark)';

function subscribeToTheme(onChange: () => void) {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const useIsDark = () =>
  useSyncExternalStore(
    subscribeToTheme,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
