import { randomUUID } from 'node:crypto';

import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';

import './helpers/engine';

async function openPicture() {
  const picture = env.PICTURES.getByName(randomUUID());
  await picture.open({ target: 'ring', secondsBetween: 3 });
  return picture;
}
const progress = (exposures: number) => ({ exposures, stack: new Uint8Array(4) });

it('says that a step was cut off with its Worker, and that the next attempt is its second', async () => {
  const picture = await openPicture();
  await picture.beginExposure(1);
  await picture.endExposure(progress(1));
  await picture.beginExposure(2);
  await picture.beginExposure(2);
  await picture.endExposure(progress(2));
  const { exposures, log } = (await picture.read())!;
  expect(exposures).toBe(2);
  expect(log.map(({ number, attempt, outcome }) => [number, attempt, outcome])).toEqual([[1, 1, 'done'], [2, 1, 'failed'], [2, 2, 'done']]);
});

it('counts an exposure once, also when its step ran twice', async () => {
  const picture = await openPicture();
  for (let run = 0; run < 2; run++) {
    await picture.beginExposure(1);
    await picture.endExposure(progress(1));
  }
  expect(await picture.read()).toMatchObject({ exposures: 1, log: [{ attempt: 1 }, { attempt: 2 }] });
});

it('knows an open question from an answered and a forgotten one', async () => {
  const [answered, forgotten] = [await openPicture(), await openPicture()];
  for (const picture of [answered, forgotten]) {
    expect(await picture.answer('stop')).toBeNull();
    await picture.ask();
    await picture.ask();
    expect(await picture.read()).toMatchObject({ status: 'asking', log: [{ what: 'question', outcome: 'open' }] });
  }
  expect(await answered.answer('wait')).toBe('wait');
  expect(await answered.answer('stop')).toBe('wait');
  expect(await answered.closeQuestion()).toBe('wait');
  expect(await answered.read()).toMatchObject({ status: 'working', log: [{ outcome: 'answered' }] });
  expect(await forgotten.closeQuestion()).toBe('stop');
  await forgotten.end('ready');
  expect(await forgotten.read()).toMatchObject({ status: 'ready', log: [{ outcome: 'unanswered' }] });
});

it('does not change a picture that is over, whatever a late step says', async () => {
  const picture = await openPicture();
  await picture.beginExposure(1);
  await picture.end('cancelled');
  const over = await picture.read();
  await picture.endExposure(progress(1));
  await picture.beginExposure(2);
  await picture.end('failed');
  expect(await picture.read()).toEqual(over);
  expect(await picture.readStack()).toBeNull();
});
