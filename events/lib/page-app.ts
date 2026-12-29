import { useSyncExternalStore } from 'react';

import type { ShipName } from '@/mcp/ships';

import { askServer, followRequest, unfollowRequest, type Exchange, type SignedIn } from './ai-app';
import type { Letter } from './harbour-view';
import { letShipIn, openMyHarbour, readMyHarbour, refreshMyHarbour } from './my-harbour';

/** The page's own AI app, in this browser. It signs in once, and everything on the page shares it. */
let signingIn: Promise<SignedIn> | undefined;
let signedInAt = 0;

/** A token lasts an hour. */
const FIFTY_MINUTES = 50 * 60_000;

export function signInPage(): Promise<SignedIn> {
  if (Date.now() - signedInAt > FIFTY_MINUTES) signingIn = undefined;
  if (!signingIn) signedInAt = Date.now();
  signingIn ??= openMyHarbour()
    .then(() => fetch('/api/app/sign-in', { method: 'POST' }))
    .then(async (response) => {
      const body = (await response.json()) as SignedIn & { message?: string };
      if (!response.ok) throw new Error(body.message ?? 'The page could not sign in.');
      restoreFollowing(body.inbox.url);
      return body;
    })
    .catch((error: unknown) => {
      signingIn = undefined;
      throw error;
    });
  return signingIn;
}

export const serverAddress = () => `${window.location.origin}/mcp`;

/** Sends one MCP request. When the server does not know the token any more, the page signs in again, once. */
export async function ask(method: string, makeParams: (app: SignedIn) => Record<string, unknown> = () => ({})): Promise<Exchange> {
  const app = await signInPage();
  const exchange = await askServer(serverAddress(), app.accessToken, method, makeParams(app));
  if (exchange.status !== 401) return exchange;
  signingIn = undefined;
  const again = await signInPage();
  return askServer(serverAddress(), again.accessToken, method, makeParams(again));
}

/** The ships this page follows, and until when. */
let following: ReadonlyMap<string, number> = new Map();
const listeners = new Set<() => void>();
const NOTHING: ReadonlyMap<string, number> = new Map();

function showFollowing(next: ReadonlyMap<string, number>) {
  following = next;
  for (const listener of listeners) listener();
}

/** The server goes on when the page is closed, so the page remembers what it asked for. */
let memory = '';

function restoreFollowing(inbox: string) {
  memory = `following:${inbox}`;
  const known = JSON.parse(localStorage.getItem(memory) ?? '[]') as [string, number][];
  showFollowing(new Map([...known, ...following].filter(([, until]) => until > Date.now())));
}

function setFollowing(ship: string, until?: number) {
  const next = new Map(following);
  next.delete(ship);
  if (until) next.set(ship, until);
  localStorage.setItem(memory, JSON.stringify([...next]));
  showFollowing(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useFollowing = () => useSyncExternalStore(subscribe, () => following, () => NOTHING);

/** The server took the subscription, wherever it was sent from. */
export const noteFollowing = (ship: string, refreshBefore: string) => setFollowing(ship, Date.parse(refreshBefore));

/** "Tell me when this ship comes in." */
export async function follow(ship: ShipName): Promise<Exchange> {
  const exchange = await ask('events/subscribe', (app) => followRequest(ship, app));
  if (exchange.answer.error) throw new Error(exchange.answer.error.message);
  noteFollowing(ship, String(exchange.answer.result?.refreshBefore));
  return exchange;
}

/** "I don't need to know any more." */
export async function unfollow(ship: ShipName): Promise<Exchange> {
  const exchange = await ask('events/unsubscribe', (app) => unfollowRequest(ship, app));
  if (exchange.answer.error) throw new Error(exchange.answer.error.message);
  setFollowing(ship);
  return exchange;
}

/** What the newest arrival of a ship brought to this page's inbox. */
export function letterAbout(ship: string): Letter | undefined {
  const { arrivals = [], letters = [] } = readMyHarbour().view ?? {};
  const arrival = arrivals.find((candidate) => candidate.ship === ship);
  return arrival && letters.find(({ data, happenedAt }) => data.ship === ship && happenedAt >= arrival.at);
}

const LONGEST_WAIT = 4_000;
const LOOK_EVERY = 150;
const SOON = 60_000;

export const isIn = (ship: string) => Boolean(readMyHarbour().view?.arrivals.some((arrival) => arrival.ship === ship));

/** Lets a ship in, unless it is in already, and waits for the letter about it when this page follows the ship. */
export async function letIn(ship: ShipName): Promise<Letter | undefined> {
  const until = following.get(ship);
  if (!isIn(ship)) {
    if (until && until - Date.now() < SOON) await follow(ship);
    await letShipIn(ship);
  }
  if (!until) return undefined;
  for (let waited = 0; waited < LONGEST_WAIT && !letterAbout(ship); waited += LOOK_EVERY) {
    await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY));
    await refreshMyHarbour();
  }
  return letterAbout(ship);
}
