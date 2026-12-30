import { createHook, getStepMetadata, getWritable, setAttributes, sleep } from 'workflow';

import { addToStack, expose, EXPOSURES } from '../observatory/exposure';
import type { TargetId } from '../observatory/targets';

export const RULES = { cloudsAfter: 7, minutesToAnswer: 10 };

export type CloudAnswer = 'wait' | 'stop';

export interface Order {
  target: TargetId;
  seed: number;
  secondsBetween: number;
  /** This exposure fails the first time, to show what happens then. */
  failsAt?: number;
  /** Where the answer to the question arrives. */
  questionToken: string;
}

/** What people see of the picture while the work goes on. */
export interface Progress {
  exposures: number;
  stack: Uint8Array;
}

/** Takes minutes, and no server has to stay awake for it. After every step, the engine writes down what is done. */
export async function takePicture(order: Order) {
  'use workflow';
  let stack: Uint8Array | undefined;

  for (let number = 1; number <= EXPOSURES; number++) {
    if (number === RULES.cloudsAfter + 1 && (await askAboutClouds(order.questionToken)) === 'stop') break;
    if (number > 1) await sleep(order.secondsBetween * 1000);
    stack = await takeExposure(order, number, stack);
  }
}

/** Waits for a person. When nobody answers in time, the picture stays as it is. */
async function askAboutClouds(token: string): Promise<CloudAnswer> {
  using question = createHook<CloudAnswer>({ token });
  const timeIsOver = sleep(`${RULES.minutesToAnswer} minutes`).then(() => 'stop' as const);
  const answer = await Promise.race([question, timeIsOver]);
  // Two people can answer at the same moment. This says which answer counts
  await setAttributes({ answer });
  return answer;
}

/** One step. If it fails, the engine runs it again, and nothing before it. */
async function takeExposure(order: Order, number: number, stackSoFar?: Uint8Array): Promise<Uint8Array> {
  'use step';
  const { attempt } = getStepMetadata();
  if (number === order.failsAt && attempt === 1) throw new Error('The telescope shook, and this exposure is lost.');

  const exposure = expose(order.target, order.seed + number);
  const stack = addToStack(stackSoFar, exposure, number);
  await showProgress({ exposures: number, stack });
  return stack;
}

async function showProgress(progress: Progress) {
  const writer = getWritable<Progress>().getWriter();
  await writer.write(progress);
  writer.releaseLock();
}
