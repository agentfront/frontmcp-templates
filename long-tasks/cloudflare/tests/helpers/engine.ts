import { env } from 'cloudflare:workers';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { afterAll } from 'vitest';

import { EXPOSURES } from '@/observatory/exposure';

/** What worker.ts exports, without the page, and the report of the guide. */
const ENTRY = `
export { PictureStore } from './observatory/picture-store';
export { StartCounter } from './observatory/start-counter';
export { TakePicture } from './workflows/take-picture';
export { WriteReport } from './guide/workflows/write-report';
export default { fetch: () => new Response() };`;

const { outputFiles } = await build({
  stdin: { contents: ENTRY, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  external: ['cloudflare:*', 'node:*'],
  alias: { '@': process.cwd() },
});

const workflow = (name: string, exportName: string) => ({ type: 'workflow' as const, name, worker: 'observatory', exportName });
const object = (exportName: string) => ({ type: 'durable-object' as const, worker: 'observatory', exportName });
const storage = { type: 'durable-object' as const, storage: 'sqlite' as const };

/** The work, the engine and the stores, in the real runtime of Workers on this computer. */
const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'observatory',
        compatibilityDate: '2026-12-01',
        compatibilityFlags: ['nodejs_compat'],
        manifest: { mainModule: 'worker.js', modulesRoot: '/', modules: { 'worker.js': { type: 'esm', contents: outputFiles[0]!.text } } },
        env: {
          TAKE_PICTURE: workflow('pictures', 'TakePicture'),
          WRITE_REPORT: workflow('reports', 'WriteReport'),
          PICTURES: object('PictureStore'),
          STARTS: object('StartCounter'),
          PICTURES_AN_HOUR: { type: 'text', value: process.env.PICTURES_AN_HOUR! },
        },
        exports: { PictureStore: storage, StartCounter: storage, TakePicture: { type: 'workflow', name: 'pictures' }, WriteReport: { type: 'workflow', name: 'reports' } },
      },
    },
  ],
});
Object.assign(env, await runtime.getBindings());

let introspector: Awaited<ReturnType<typeof runtime.unsafeIntrospectWorkflow>> | undefined;

interface Sky {
  /** No waits before the exposures up to this one. The telescope waits as always before the next. */
  clearUpTo?: number;
  isAnybodyThere?: boolean;
}

/** Says how the next pictures go: without most of their waits, so a test needs no minutes. */
export async function setSky({ clearUpTo = EXPOSURES, isAnybodyThere = true }: Sky = {}) {
  await introspector?.dispose();
  introspector = await runtime.unsafeIntrospectWorkflow('observatory', 'TakePicture');
  await introspector.modifyAll(async (picture) => {
    await picture.disableRetryDelays();
    await picture.disableSleeps(Array.from({ length: clearUpTo - 1 }, (_, index) => ({ name: `wait for exposure ${index + 2}` })));
    if (!isAnybodyThere) await picture.forceEventTimeout({ name: 'wait for an answer' });
  });
}

/** The report of the guide sleeps for 30 seconds. */
export async function skipSleepsOfReports() {
  const reports = await runtime.unsafeIntrospectWorkflow('observatory', 'WriteReport');
  await reports.modifyAll((report) => report.disableSleeps());
}

afterAll(async () => {
  await introspector?.dispose();
  await runtime.dispose();
});
