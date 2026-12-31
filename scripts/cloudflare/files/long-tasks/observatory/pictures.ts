import { createHash, randomBytes, randomInt } from 'node:crypto';

import { env } from 'cloudflare:workers';

import type { CloudAnswer, Progress } from '@/workflows/take-picture';

import type { Picture } from './picture-store';
import { endPicture, pictureOf, starts } from './stores';
import type { TargetId } from './targets';
import type { Telescope } from './telescope';

export type { Picture } from './picture-store';

/** The engine only gets a hash, so nobody who reads its dashboard finds a key there. */
export const keyOf = (pictureId: string) => createHash('sha256').update(pictureId).digest('hex');

/** The engine forgets what the steps returned a day after the end. */
const retention = { successRetention: '1 day', errorRetention: '1 day' } as const;

/** Starts the work, and does not wait for it. The id is the only key to the picture: nothing lists it, and nobody can guess it. */
export async function startPicture(target: TargetId, telescope: Telescope): Promise<{ pictureId: string } | { limit: string }> {
  const pictureId = randomBytes(16).toString('hex');
  const key = keyOf(pictureId);
  const limit = await starts().enter(key);
  if (limit) return { limit };
  try {
    await pictureOf(key).open({ target, secondsBetween: telescope.secondsBetween });
    await env.TAKE_PICTURE.create({ id: key, params: { target, seed: randomInt(2 ** 31), ...telescope }, retention });
  } catch (error) {
    await starts().forget(key);
    throw error;
  }
  return { pictureId };
}

/** How far a picture is, or undefined when there is none with this id. */
export const findPicture = async (pictureId: string): Promise<Picture | undefined> => (await pictureOf(keyOf(pictureId)).read()) ?? undefined;

/** The newest stack of exposures. The steps write it down as they go. */
export const readStack = async (pictureId: string): Promise<Progress | undefined> => (await pictureOf(keyOf(pictureId)).readStack()) ?? undefined;

/** Brings an answer to the open question, and says which answer counts. Undefined means that nothing asks any more. */
export async function answerQuestion(pictureId: string, answer: CloudAnswer): Promise<CloudAnswer | undefined> {
  const key = keyOf(pictureId);
  const first = await pictureOf(key).answer(answer);
  if (first === answer) await wakeUp(key);
  return first ?? undefined;
}

/** The answer is written down already. If this fails, the work reads it when its 10 minutes are over. */
async function wakeUp(key: string) {
  try {
    const work = await env.TAKE_PICTURE.get(key);
    await work.sendEvent({ type: 'answer', payload: null });
  } catch (error) {
    console.error('The answer waits until the time is over', error);
  }
}

export async function cancelPicture(pictureId: string): Promise<void> {
  const key = keyOf(pictureId);
  await endPicture(key, 'cancelled');
  try {
    const work = await env.TAKE_PICTURE.get(key);
    await work.terminate();
  } catch (error) {
    // It ended at the same moment. Nothing that a late step does changes the picture any more
    console.error('The work was over already', error);
  }
}
