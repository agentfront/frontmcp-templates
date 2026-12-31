import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';

import { addToStack, expose, EXPOSURES } from '@/observatory/exposure';
import { endPicture, pictureOf } from '@/observatory/stores';
import type { TargetId } from '@/observatory/targets';

export const RULES = { cloudsAfter: 7, minutesToAnswer: 10 };

export type CloudAnswer = 'wait' | 'stop';

export interface Order {
  target: TargetId;
  seed: number;
  secondsBetween: number;
  /** This exposure fails the first time, to show what happens then. */
  failsAt?: number;
}

/** What people see of the picture while the work goes on. */
export interface Progress {
  exposures: number;
  stack: Uint8Array;
}

/** A step that fails runs again after a second, and nothing before it. */
const AGAIN = { retries: { limit: 3, delay: '1 second', backoff: 'constant' } } as const;

/** Takes minutes, and no Worker has to stay awake for it. After every step, the engine writes down what is done. */
export class TakePicture extends WorkflowEntrypoint<unknown, Order> {
  override async run({ payload: order, instanceId: key }: Readonly<WorkflowEvent<Order>>, step: WorkflowStep) {
    try {
      await takePicture(order, key, step);
      await step.do('the picture is ready', () => endPicture(key, 'ready'));
    } catch (error) {
      await step.do('the picture failed', () => endPicture(key, 'failed'));
      throw error;
    }
  }
}

/** The whole plan. The names of the steps tell the engine which of them are done already. */
async function takePicture(order: Order, key: string, step: WorkflowStep) {
  let stack: Uint8Array | undefined;

  for (let number = 1; number <= EXPOSURES; number++) {
    if (number === RULES.cloudsAfter + 1 && (await askAboutClouds(key, step)) === 'stop') break;
    if (number > 1) await step.sleep(`wait for exposure ${number}`, order.secondsBetween * 1000);
    const stackSoFar = stack;
    stack = await step.do(`exposure ${number}`, AGAIN, ({ attempt }) => takeExposure(order, key, number, attempt, stackSoFar));
  }
}

/** Waits for a person. When nobody answers in time, the picture stays as it is. */
async function askAboutClouds(key: string, step: WorkflowStep): Promise<CloudAnswer> {
  await step.do('ask about the clouds', () => pictureOf(key).ask());
  const timeIsOver = () => undefined;
  await step.waitForEvent('wait for an answer', { type: 'answer', timeout: `${RULES.minutesToAnswer} minutes` }).catch(timeIsOver);
  // Two people can answer at the same moment. The picture knows which answer came first
  return step.do('read the answer', () => pictureOf(key).closeQuestion());
}

/** One step. If it fails, the engine runs it again. */
async function takeExposure(order: Order, key: string, number: number, attempt: number, stackSoFar?: Uint8Array): Promise<Uint8Array> {
  const picture = pictureOf(key);
  await picture.beginExposure(number);
  if (number === order.failsAt && attempt === 1) {
    await picture.failExposure();
    throw new Error('The telescope shook, and this exposure is lost.');
  }
  const exposure = expose(order.target, order.seed + number);
  const stack = addToStack(stackSoFar, exposure, number);
  await picture.endExposure({ exposures: number, stack });
  return stack;
}
