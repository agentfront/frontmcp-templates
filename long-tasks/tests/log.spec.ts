import { expect, it } from 'vitest';

import { readLog } from '@/observatory/log';

const events = (...types: [eventType: string, correlationId?: string][]) => types.map(([eventType, correlationId], index) => ({ eventType, correlationId, createdAt: new Date(index * 1000) })) as never;

it('reads a step that was cut off with its server as failed, and the next attempt as its second', () => {
  const { exposures, log } = readLog(events(['run_created'], ['run_started'], ['step_started', 'one'], ['step_completed', 'one'], ['step_started', 'two'], ['step_started', 'two'], ['step_completed', 'two']));
  expect(exposures).toBe(2);
  expect(log.map(({ number, attempt, outcome }) => [number, attempt, outcome])).toEqual([[1, 1, 'done'], [2, 1, 'failed'], [2, 2, 'done']]);
});

it('knows an open question from an answered and a forgotten one', () => {
  const asked: [string, string?][] = [['run_created'], ['hook_created', 'the key'], ['step_started', 'one'], ['step_completed', 'one'], ['hook_created', 'question']];
  expect(readLog(events(...asked), 'the key').status).toBe('asking');
  expect(readLog(events(...asked, ['hook_received', 'question']), 'the key').log.at(-1)).toMatchObject({ outcome: 'answered', took: 1000 });
  expect(readLog(events(...asked, ['hook_disposed', 'question'], ['run_completed']), 'the key')).toMatchObject({ status: 'ready', exposures: 1, log: [{}, { outcome: 'unanswered' }] });
});

it('says so when the engine gave up', () => {
  const { status, exposures } = readLog(events(['run_created'], ['step_started', 'one'], ['step_retrying', 'one'], ['step_started', 'one'], ['step_failed', 'one'], ['run_failed']));
  expect([status, exposures]).toEqual(['failed', 0]);
});
