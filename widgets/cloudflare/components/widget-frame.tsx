'use client';

import type { AppBridge } from '@modelcontextprotocol/ext-apps/app-bridge';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { ToolCall } from '@/lib/tool-info';
import { hostWidget, type DisplayMode, type WidgetEvents } from '@/lib/widget-host';

const LOWEST = 200;
const HIGHEST = 900;

interface WidgetFrameProps extends Pick<WidgetEvents, 'onModelContext' | 'onToolCall'> {
  /** A finished call of a tool with a widget. Another call gets a new widget, as in a chat. */
  call: ToolCall;
  /** A wide place gets larger seats. This is about its height until the widget says how high it is. */
  isWide?: boolean;
}

/** Shows a tool's widget as an AI app does: its page comes from the server, and runs in a locked frame. */
export const WidgetFrame = (props: WidgetFrameProps) => <Frame key={props.call.toolCallId} {...props} />;

function Frame({ call, isWide, ...handlers }: WidgetFrameProps) {
  const [height, setHeight] = useState(() => (isWide && window.innerWidth >= 700 ? 544 : 460));
  const [mode, setMode] = useState<DisplayMode>('inline');
  const [problem, setProblem] = useState(false);
  const isDark = useIsDark();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const bridge = useRef<AppBridge>(undefined);
  const latest = useRef(handlers);
  latest.current = handlers;
  const context = { theme: isDark ? ('dark' as const) : ('light' as const), displayMode: mode, availableDisplayModes: ['inline' as const, 'fullscreen' as const] };

  useEffect(() => {
    let isGone = false;
    const events: WidgetEvents = {
      onModelContext: (news) => latest.current.onModelContext?.(news),
      onToolCall: (...news) => latest.current.onToolCall?.(...news),
      onSize: (wanted) => setHeight(Math.min(Math.max(Math.ceil(wanted), LOWEST), HIGHEST)),
      onDisplayMode: setMode,
    };
    hostWidget(frame.current!, call, context, events)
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
    // One frame shows one call. The context changes below
  }, []);

  useEffect(() => bridge.current?.setHostContext(context), [isDark, mode]);

  // The top layer lies over everything, and the frame is not moved, so the widget keeps what the person picked
  useEffect(() => {
    const element = box.current!;
    if (mode === 'inline') return;
    element.showPopover();
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMode('inline');
    window.addEventListener('keydown', close);
    return () => {
      element.hidePopover();
      window.removeEventListener('keydown', close);
    };
  }, [mode]);

  if (problem) return <p role="alert" className="p-5 text-danger">The page of this widget did not arrive. Reload to try again.</p>;
  return (
    <div ref={box} popover="manual" className="widget-box">
      {mode === 'fullscreen' && (
        <button type="button" className="button-plain m-3 justify-self-end" onClick={() => setMode('inline')}>
          Back to the chat
        </button>
      )}
      <iframe ref={frame} title="Seat map" sandbox="allow-scripts" className="block w-full flex-1 border-0" style={{ height, colorScheme: context.theme }} />
    </div>
  );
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
