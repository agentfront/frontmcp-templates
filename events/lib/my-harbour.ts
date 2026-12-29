import { useSyncExternalStore } from 'react';

import type { ShipName } from '@/mcp/ships';

import type { HarbourView } from './harbour-view';

export type OpenHarbour = Extract<HarbourView, { needs?: undefined }>;

/** The harbour of this browser. The page never holds its key: it is in a cookie that scripts can't read. */
export interface MyHarbour {
  state: 'opening' | 'open' | 'locked' | 'unreachable';
  view?: OpenHarbour;
}

const FIRST: MyHarbour = { state: 'opening' };
let current = FIRST;
const listeners = new Set<() => void>();

function change(next: Partial<MyHarbour>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener();
}

let sent = 0;
let shown = 0;

/** Asks the server about the harbour, and shows the answer unless a newer one is shown already. */
async function ask(path: string, init?: RequestInit): Promise<HarbourView> {
  const turn = ++sent;
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  const body = (await response.json().catch(() => ({ message: 'The server did not answer. Try again.' }))) as HarbourView & { message?: string };
  if (!response.ok) throw new Error(body.message ?? 'The server did not answer. Try again.');
  if (turn < shown) return body;
  shown = turn;
  if (body.needs) change({ state: body.needs === 'password' ? 'locked' : 'opening', view: undefined });
  else change({ state: 'open', view: body });
  return body;
}

const post = (path: string, body: object = {}) => ask(path, { method: 'POST', body: JSON.stringify(body) });

export async function refreshMyHarbour(): Promise<HarbourView> {
  try {
    const view = await ask('/api/harbour');
    return view.needs === 'harbour' ? await post('/api/harbour') : view;
  } catch (error) {
    change({ state: 'unreachable' });
    throw error;
  }
}

let opening: Promise<HarbourView> | undefined;

/** Opens the harbour once, for everything on the page. */
export function openMyHarbour(): Promise<HarbourView> {
  opening ??= refreshMyHarbour().catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

export const letShipIn = (ship: ShipName) => post('/api/harbour/ships', { ship });
export const clearMyHarbour = () => post('/api/harbour/clear');
export const signIn = (password: string) => post('/api/harbour', { password });

export async function signOut() {
  await fetch('/api/harbour', { method: 'DELETE' });
  // Everything on the page belonged to the harbour, also the token of its chat
  window.location.reload();
}

const LATER = 4_000;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Looks again now and then, because a ship can come in from another tab. Never while nobody sees the page. */
function lookAgain() {
  clearTimeout(timer);
  if (listeners.size === 0 || document.hidden) return;
  timer = setTimeout(() => void refreshMyHarbour().catch(() => undefined).finally(lookAgain), LATER);
}

function onVisibilityChange() {
  if (!document.hidden) void refreshMyHarbour().catch(() => undefined).finally(lookAgain);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener('visibilitychange', onVisibilityChange);
    void openMyHarbour().catch(() => undefined).finally(lookAgain);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export const useMyHarbour = () => useSyncExternalStore(subscribe, () => current, () => FIRST);
export const readMyHarbour = () => current;
