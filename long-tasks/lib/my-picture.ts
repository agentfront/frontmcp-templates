import { useSyncExternalStore } from 'react';

import type { CallToolResult } from '@ai-sdk/mcp';

import type { LogEntry, Status } from '@/observatory/log';
import type { TargetId } from '@/observatory/targets';

import { connectFromBrowser, type TelescopeName } from './browser-client';
import { textOf } from './tool-info';

export interface Report {
  summary: string;
  target: string;
  status: Status;
  exposures: number;
  ofExposures: number;
  log: LogEntry[];
}

/** The picture of this browser. Its id is kept here, so a reload or a second tab goes on with the same one. */
export interface MyPicture {
  target: TargetId;
  isStarting: boolean;
  pictureId?: string;
  /** What `take_picture` said, and how fast. */
  started?: { summary: string; milliseconds: number };
  report?: Report;
  /** The picture after each number of exposures, as far as this page saw them. */
  images: Record<number, string>;
  problem?: string;
}

const KEPT_AT = 'long-tasks:picture';
const PAUSE = 1_000;
const MOST_FAILURES = 5;
const NO_ANSWER = 'The server does not answer. The work may still go on.';

const FIRST: MyPicture = { target: 'whirlpool', isStarting: false, images: {} };
let current = FIRST;
let failures = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function change(next: Partial<MyPicture>) {
  current = { ...current, ...next };
  for (const listener of listeners) listener();
}

export const isOver = (status?: Status) => status === 'ready' || status === 'cancelled' || status === 'failed';
export const latestImage = ({ images, report }: MyPicture) => images[report?.exposures ?? 0] ?? Object.values(images).at(-1);

async function call<Data>(name: string, input: Record<string, unknown>, telescope?: TelescopeName): Promise<{ data: Data; image?: string }> {
  const client = await connectFromBrowser(telescope);
  const result: CallToolResult = await client.callTool({ name, arguments: input });
  if (result.isError || !result.structuredContent) throw new Refused(textOf(result));
  const image = (result.content as { type: string; mimeType?: string; data?: string }[]).find(({ type }) => type === 'image');
  return { data: result.structuredContent as Data, image: image && `data:${image.mimeType};base64,${image.data}` };
}

/** The server answered, and said no. */
class Refused extends Error {}

const readProblem = (error: unknown) => (error instanceof Refused ? error.message : 'The server did not answer. Try again.');

export async function takePicture(target: TargetId, telescope: TelescopeName = 'quick') {
  if (current.isStarting) return;
  clearTimeout(timer);
  change({ ...FIRST, target, isStarting: true, pictureId: undefined, started: undefined, report: undefined, problem: undefined });
  const startedAt = performance.now();
  try {
    const { data } = await call<{ pictureId: string; summary: string }>('take_picture', { target }, telescope);
    change({ isStarting: false, pictureId: data.pictureId, started: { summary: data.summary, milliseconds: performance.now() - startedAt } });
    keep({ pictureId: data.pictureId, target });
    failures = 0;
    await look();
  } catch (error) {
    console.error(error);
    change({ isStarting: false, problem: readProblem(error) });
  }
}

/** Asks how far the picture is, and again a little later. Never while nobody sees the page, and never for work that is over. */
async function look() {
  clearTimeout(timer);
  const { pictureId, report } = current;
  if (!pictureId || document.hidden || listeners.size === 0 || (isOver(report?.status) && latestImage(current))) return;
  try {
    const have = Math.max(0, ...Object.keys(current.images).map(Number));
    const { data, image } = await call<Report>('watch_picture', { pictureId, have });
    if (current.pictureId !== pictureId) return;
    failures = 0;
    change({ report: data, problem: undefined, ...(image && { images: { ...current.images, [data.exposures]: image } }) });
    if (isOver(data.status)) return;
  } catch (error) {
    if (current.pictureId !== pictureId) return;
    if (error instanceof Refused) return forget();
    failures += 1;
    if (failures >= MOST_FAILURES) return change({ problem: NO_ANSWER });
  }
  timer = setTimeout(look, PAUSE * 2 ** failures);
}

export function lookAgain() {
  failures = 0;
  change({ problem: undefined });
  void look();
}

async function act(name: string, input: Record<string, unknown>) {
  try {
    await call(name, { pictureId: current.pictureId, ...input });
  } catch (error) {
    if (!(error instanceof Refused)) change({ problem: readProblem(error) });
  }
  await look();
}

export const answerQuestion = (answer: 'wait' | 'stop') => act('answer_question', { answer });
export const cancelPicture = () => act('cancel_picture', {});

export function forget() {
  clearTimeout(timer);
  keep(undefined);
  change({ ...FIRST, target: current.target, pictureId: undefined, started: undefined, report: undefined, problem: undefined });
}

function keep(picture: { pictureId: string; target: TargetId } | undefined) {
  try {
    if (picture) localStorage.setItem(KEPT_AT, JSON.stringify(picture));
    else localStorage.removeItem(KEPT_AT);
  } catch {
    // A browser that keeps nothing still shows the picture until the page is closed
  }
}

/** Goes on with the picture this browser knows, also when another tab started it. */
function resume() {
  let kept: { pictureId?: string; target?: TargetId } = {};
  try {
    kept = JSON.parse(localStorage.getItem(KEPT_AT) ?? '{}');
  } catch {
    return;
  }
  if (!kept.pictureId || kept.pictureId === current.pictureId) return void look();
  change({ ...FIRST, target: kept.target ?? 'whirlpool', pictureId: kept.pictureId, started: undefined, report: undefined, problem: undefined });
  void look();
}

const onStorage = ({ key }: StorageEvent) => key === KEPT_AT && resume();
const onVisible = () => !document.hidden && void look();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    resume();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearTimeout(timer);
    window.removeEventListener('storage', onStorage);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

export const useMyPicture = () => useSyncExternalStore(subscribe, () => current, () => FIRST);
