import { useSyncExternalStore } from 'react';

import type { DeskView, RequestView } from './desk-view';

export type OpenDesk = Extract<DeskView, { needs?: undefined }>;

/** The desk of this browser. The page never holds the secret: it is in a cookie that scripts can't read. */
export interface MyDesk {
  state: 'opening' | 'open' | 'locked' | 'unreachable';
  view?: OpenDesk;
  /** How far the server's clock is ahead of this one, for countdowns. */
  clockAhead: number;
}

const FIRST: MyDesk = { state: 'opening', clockAhead: 0 };
let current = FIRST;
const listeners = new Set<() => void>();

function change(next: Partial<MyDesk>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener();
}

let sent = 0;
let shown = 0;

/** Asks the server about the desk, and shows the answer unless a newer one is shown already. */
async function ask(path: string, init?: RequestInit): Promise<DeskView> {
  const turn = ++sent;
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  const body = (await response.json()) as DeskView & { message?: string };
  if (!response.ok) throw new Error(body.message ?? 'The server did not answer.');
  if (turn < shown) return body;
  shown = turn;
  if (body.needs) change({ state: body.needs === 'password' ? 'locked' : 'opening', view: undefined });
  else change({ state: 'open', view: body, clockAhead: body.now - Date.now() });
  return body;
}

const post = (path: string, body: object = {}) => ask(path, { method: 'POST', body: JSON.stringify(body) });

let creating: Promise<DeskView> | undefined;

/** Two that ask at once get the same desk. */
function create() {
  creating ??= post('/api/desk').finally(() => {
    creating = undefined;
  });
  return creating;
}

export async function refreshMyDesk(): Promise<DeskView> {
  try {
    await creating;
    const view = await ask('/api/desk');
    return view.needs === 'desk' ? await create() : view;
  } catch (error) {
    change({ state: 'unreachable' });
    throw error;
  }
}

let opening: Promise<string> | undefined;

/** Opens the desk once, and gives the path of its MCP server. That one answers without a password too. */
export function openMyDesk(): Promise<string> {
  opening ??= refreshMyDesk()
    .then((view) => (view.needs ? '/mcp' : view.mcpPath))
    .catch((error: unknown) => {
      opening = undefined;
      throw error;
    });
  return opening;
}

export const decide = (requestId: string, isYes: boolean, reason?: string) => post('/api/desk/decision', { requestId, isYes, reason });
export const emptyMyDesk = () => post('/api/desk/clear');
export const signIn = (password: string) => post('/api/desk', { password });

export async function signOut() {
  await fetch('/api/desk', { method: 'DELETE' });
  await refreshMyDesk();
}

const isOpen = ({ status }: RequestView) => status === 'waiting' || status === 'approved';

const SOON = 2_000;
const LATER = 8_000;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Looks again soon while something waits, and never while nobody sees the page. */
function lookAgain() {
  clearTimeout(timer);
  if (listeners.size === 0 || document.hidden) return;
  const isWaiting = current.view?.requests.some(isOpen);
  timer = setTimeout(() => void refreshMyDesk().catch(() => undefined).finally(lookAgain), isWaiting ? SOON : LATER);
}

function onVisibilityChange() {
  if (!document.hidden) void refreshMyDesk().catch(() => undefined).finally(lookAgain);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener('visibilitychange', onVisibilityChange);
    void openMyDesk().catch(() => undefined).finally(lookAgain);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/** Calls the listener now, and each time the desk changes. */
export function whenMyDeskChanges(listener: () => void): () => void {
  const stop = subscribe(listener);
  queueMicrotask(listener);
  return stop;
}

export const useMyDesk = () => useSyncExternalStore(subscribe, () => current, () => FIRST);
export const readMyDesk = () => current;
