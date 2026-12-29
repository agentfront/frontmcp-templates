import { useSyncExternalStore } from 'react';

import type { Attack, AttackResult } from '@/house/attacks';

import type { Holder, PageView, Person } from './house-view';
import { askServer, type Exchange } from './mcp-request';
import type { FullBoxes, Mail } from './say';

/** What the server answered one person: how long the sign-in took, the tools they see, and their mail. */
export interface Visit {
  person: Person;
  signInTook?: number;
  tools: string[];
  mail?: Mail;
  /** What the tool said when it had nothing for this person. */
  note?: string;
  full?: FullBoxes;
  took: number;
}

export interface MyHouse {
  state: 'opening' | 'open' | 'unreachable';
  view?: PageView;
  /** The person the page speaks as. */
  chosen?: Holder;
  visits: Partial<Record<Holder, Visit>>;
}

const FIRST: MyHouse = { state: 'opening', visits: {} };
let current = FIRST;
const listeners = new Set<() => void>();

function change(next: Partial<MyHouse>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener();
}

const NO_ANSWER = 'The server did not answer. Try again.';

async function send<Answer>(path: string, init?: RequestInit): Promise<Answer> {
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' }).catch(() => {
    throw new Error(NO_ANSWER);
  });
  const body = (await response.json().catch(() => ({}))) as Answer & { message?: string };
  if (!response.ok) throw new Error(body.message ?? NO_ANSWER);
  return body;
}

const post = <Answer>(path: string, body: object = {}) => send<Answer>(path, { method: 'POST', body: JSON.stringify(body) });

let opening: Promise<PageView> | undefined;

/** Asks once whose keys this browser holds, for everything on the page. */
export function openMyHouse(): Promise<PageView> {
  opening ??= send<PageView>('/api/page').then(
    (view) => {
      change({ state: 'open', view, chosen: current.chosen ?? view.people[0]?.holder });
      return view;
    },
    (error: unknown) => {
      opening = undefined;
      change({ state: 'unreachable' });
      throw error;
    },
  );
  return opening;
}

function keepPerson(person: Person) {
  const { view } = current;
  if (view) change({ view: { ...view, people: [...view.people.filter(({ holder }) => holder !== person.holder), person] } });
}

const signingIn = new Map<Holder, Promise<{ person: Person; took: number }>>();

/** Signs one of the made-up people in, with every step an AI app makes. */
export async function signInAs(holder: Holder): Promise<{ person: Person; took: number }> {
  await openMyHouse();
  const startedAt = performance.now();
  if (!signingIn.has(holder)) {
    const answer = post<Person>('/api/page/sign-in', { person: holder }).then((person) => ({ person, took: performance.now() - startedAt }));
    signingIn.set(holder, answer.finally(() => signingIn.delete(holder)));
  }
  const signedIn = await signingIn.get(holder)!;
  keepPerson(signedIn.person);
  return signedIn;
}

const isDemo = () => current.view?.mode === 'demo';
const hasGoodKey = (holder: Holder) => (current.view?.people.find((person) => person.holder === holder)?.key.until ?? 0) > Date.now() + 60_000;

/** The key goes on at this address, because it stays on the server's side. */
export const serverOf = (holder: Holder) => `/api/page/mcp/${holder}`;

/** Sends one MCP request as a person. Without a good key, that person signs in first. */
export async function ask(holder: Holder, method: string, params: Record<string, unknown> = {}): Promise<Exchange> {
  await openMyHouse();
  if (isDemo() && !hasGoodKey(holder)) await signInAs(holder);
  const exchange = await askServer(serverOf(holder), method, params).catch(() => {
    throw new Error(NO_ANSWER);
  });
  if (exchange.status === 401 && isDemo()) {
    await signInAs(holder);
    return askServer(serverOf(holder), method, params);
  }
  if (!exchange.answer.result && !exchange.answer.error) throw new Error((exchange.answer as { message?: string }).message ?? NO_ANSWER);
  return exchange;
}

interface ToolAnswer {
  isError?: boolean;
  structuredContent?: unknown;
  content?: { text?: string }[];
}

const callTool = (holder: Holder, name: string) => ask(holder, 'tools/call', { name, arguments: {} });

/** The same question for everybody: what may I use here, and what is in my mailbox? */
export async function visit(holder: Holder, signInTook?: number): Promise<Visit> {
  const { answer } = await ask(holder, 'tools/list');
  const tools = ((answer.result?.tools ?? []) as { name: string }[]).map(({ name }) => name);
  const [asked, full] = await Promise.all([callTool(holder, 'get_my_mail'), tools.includes('find_full_mailboxes') ? callTool(holder, 'find_full_mailboxes') : undefined]);
  const mail = asked.answer.result as ToolAnswer | undefined;
  const result: Visit = {
    person: current.view!.people.find((person) => person.holder === holder)!,
    signInTook,
    tools,
    ...(mail?.isError ? { note: mail.content?.[0]?.text } : { mail: mail?.structuredContent as Mail }),
    full: (full?.answer.result as ToolAnswer | undefined)?.structuredContent as FullBoxes | undefined,
    took: asked.milliseconds,
  };
  change({ visits: { ...current.visits, [holder]: result } });
  return result;
}

export const choose = (chosen: Holder) => change({ chosen });

/** Somebody without a key asks the same. It goes straight to the server, and not through the page's keys. */
export const askWithoutKey = () =>
  askServer(`${window.location.origin}/mcp`, 'tools/call', { name: 'get_my_mail', arguments: {} }).catch(() => {
    throw new Error(NO_ANSWER);
  });

export async function tryAttack(attack: Attack, holder: Holder): Promise<AttackResult> {
  await openMyHouse();
  if (isDemo() && !hasGoodKey(holder)) await signInAs(holder);
  return post<AttackResult>('/api/page/attack', { attack, holder });
}

/** Goes to your provider. The visitor comes back with a key. */
export async function goToProvider() {
  const { goTo } = await post<{ goTo: string }>('/api/page/sign-in');
  window.location.assign(goTo);
}

export async function signOut() {
  await fetch('/api/page', { method: 'DELETE' });
  // Everything on the page belonged to that person
  window.location.assign('/');
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void openMyHouse().catch(() => undefined);
  return () => void listeners.delete(listener);
}

export const useMyHouse = () => useSyncExternalStore(subscribe, () => current, () => FIRST);
