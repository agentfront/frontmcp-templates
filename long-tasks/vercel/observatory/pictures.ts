import { createHash, randomBytes, randomInt } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';

import { getHookByToken, getRun, resumeHook, start } from 'workflow/api';
import { HookNotFoundError } from 'workflow/errors';
import { getWorld } from 'workflow/runtime';

import { takePicture, type CloudAnswer, type Progress } from '@/workflows/take-picture';

import { findLimit } from './limits';
import { readLog, type LogEntry, type Status } from './log';
import { readPages } from './pages';
import type { TargetId } from './targets';
import type { Telescope } from './telescope';

/** What the engine keeps beside the id. */
interface About {
  target: TargetId;
  secondsBetween: number;
}

export interface Picture extends About {
  status: Status;
  exposures: number;
  log: LogEntry[];
}

/** The engine only gets a hash, so nobody who reads its dashboard finds a key there. */
const hashOf = (pictureId: string) => createHash('sha256').update(pictureId).digest('hex');
export const keyOf = (pictureId: string) => `picture:${hashOf(pictureId)}`;
const questionOf = (pictureId: string) => `clouds:${hashOf(pictureId)}`;

/** Starts the work, and does not wait for it. The id is the only key to the picture: nothing lists it, and nobody can guess it. */
export async function startPicture(target: TargetId, telescope: Telescope): Promise<{ pictureId: string } | { limit: string }> {
  return inTurn(async () => {
    const limit = await findLimit();
    if (limit) return { limit };
    const pictureId = randomBytes(16).toString('hex');
    const about: About = { target, secondsBetween: telescope.secondsBetween };
    const order = { target, seed: randomInt(2 ** 31), questionToken: questionOf(pictureId), ...telescope };
    await start(takePicture, [order], { hook: { token: keyOf(pictureId), metadata: about, minRetention: '1 day' } });
    return { pictureId };
  });
}

/** One start after the other, so two of them never see the same free place. */
let latestStart: Promise<unknown> = Promise.resolve();
function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  const result = latestStart.then(work, work);
  latestStart = result.catch(() => undefined);
  return result;
}

/** A picture has about 66 events, and the engine decides how many of them it sends at once. */
async function listEvents(runId: string) {
  const { events } = await getWorld();
  return readPages((cursor) => events.list({ runId, pagination: { limit: 1000, sortOrder: 'asc', cursor }, resolveData: 'none' }));
}

/** How far a picture is, or undefined when there is none with this id. */
export async function findPicture(pictureId: string): Promise<Picture | undefined> {
  const hook = await findHook(keyOf(pictureId));
  if (!hook) return undefined;
  const [about, events] = await Promise.all([hook.metadata as Promise<About>, listEvents(hook.runId)]);
  return { ...about, ...readLog(events, hook.hookId) };
}

/** The newest stack of exposures. The steps write it down as they go. */
export async function readStack(pictureId: string): Promise<Progress | undefined> {
  const hook = await findHook(keyOf(pictureId));
  if (!hook) return undefined;
  const reader = getRun(hook.runId).getReadable<Progress>({ startIndex: -1 }).getReader();
  const { value } = await reader.read();
  await reader.cancel();
  return value;
}

/** Brings an answer to the open question, and says which answer counts. Undefined means that nothing asks any more. */
export async function answerQuestion(pictureId: string, answer: CloudAnswer): Promise<CloudAnswer | undefined> {
  try {
    const { runId } = await resumeHook(questionOf(pictureId), answer);
    return await readAnswer(runId);
  } catch (error) {
    if (HookNotFoundError.is(error)) return undefined;
    throw error;
  }
}

const TRIES = 40;

/** The work writes the first answer down as soon as it goes on. */
async function readAnswer(runId: string): Promise<CloudAnswer | undefined> {
  const world = await getWorld();
  for (let tries = 0; tries < TRIES; tries++) {
    const { attributes, status } = await world.runs.get(runId, { resolveData: 'none' });
    if (attributes?.answer) return attributes.answer as CloudAnswer;
    if (status === 'cancelled') return undefined;
    await pause(150);
  }
  throw new Error('The work did not go on after the answer.');
}

export async function cancelPicture(pictureId: string): Promise<void> {
  const hook = await findHook(keyOf(pictureId));
  if (hook) await getRun(hook.runId).cancel({ cancelReason: 'A person pressed Cancel' });
}

async function findHook(token: string) {
  try {
    return await getHookByToken(token);
  } catch (error) {
    if (HookNotFoundError.is(error)) return undefined;
    throw error;
  }
}
