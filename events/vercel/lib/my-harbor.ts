import { useSyncExternalStore } from 'react';

import type { ShipName } from '@/mcp/ships';

import type { HarborView } from './harbor-view';

export type OpenHarbor = Extract<HarborView, { needs?: undefined }>;

/** The harbor of this browser. The page never holds its key: it is in a cookie that scripts can't read. */
export interface MyHarbor {
  state: 'opening' | 'open' | 'locked' | 'unreachable';
  view?: OpenHarbor;
}

const FIRST: MyHarbor = { state: 'opening' };
let current = FIRST;
const listeners = new Set<() => void>();

function change(next: Partial<MyHarbor>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener();
}

let sent = 0;
let shown = 0;

/** Asks the server about the harbor, and shows the answer unless a newer one is shown already. */
async function ask(path: string, init?: RequestInit): Promise<HarborView> {
  const turn = ++sent;
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  const body = (await response.json().catch(() => ({ message: 'The server did not answer. Try again.' }))) as HarborView & { message?: string };
  if (!response.ok) throw new Error(body.message ?? 'The server did not answer. Try again.');
  if (turn < shown) return body;
  shown = turn;
  if (body.needs) change({ state: body.needs === 'password' ? 'locked' : 'opening', view: undefined });
  else change({ state: 'open', view: body });
  return body;
}

const post = (path: string, body: object = {}) => ask(path, { method: 'POST', body: JSON.stringify(body) });

let creating: Promise<HarborView> | undefined;

/** Two that ask at once get the same harbor. */
function create() {
  creating ??= post('/api/harbor').finally(() => {
    creating = undefined;
  });
  return creating;
}

export async function refreshMyHarbor(): Promise<HarborView> {
  try {
    await creating;
    const view = await ask('/api/harbor');
    return view.needs === 'harbor' ? await create() : view;
  } catch (error) {
    change({ state: 'unreachable' });
    throw error;
  }
}

let opening: Promise<HarborView> | undefined;

/** Opens the harbor once, for everything on the page. */
export function openMyHarbor(): Promise<HarborView> {
  opening ??= refreshMyHarbor().catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

export const letShipIn = (ship: ShipName) => post('/api/harbor/ships', { ship });
export const clearMyHarbor = () => post('/api/harbor/clear');
export const signIn = (password: string) => post('/api/harbor', { password });

export async function signOut() {
  await fetch('/api/harbor', { method: 'DELETE' });
  // Everything on the page belonged to the harbor, also the token of its chat
  window.location.reload();
}

const LATER = 4_000;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Looks again now and then, because a ship can come in from another tab. Never while nobody sees the page. */
function lookAgain() {
  clearTimeout(timer);
  if (listeners.size === 0 || document.hidden) return;
  timer = setTimeout(() => void refreshMyHarbor().catch(() => undefined).finally(lookAgain), LATER);
}

function onVisibilityChange() {
  if (!document.hidden) void refreshMyHarbor().catch(() => undefined).finally(lookAgain);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener('visibilitychange', onVisibilityChange);
    void openMyHarbor().catch(() => undefined).finally(lookAgain);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export const useMyHarbor = () => useSyncExternalStore(subscribe, () => current, () => FIRST);
export const readMyHarbor = () => current;
