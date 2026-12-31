import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { build } from 'esbuild';
import { Miniflare } from 'miniflare';

/** Runs one class of a Durable Object in the real runtime of Workers, on this computer. It can restart, and then has only what it wrote down. */
export async function runObject<Namespace>(file: string, className: string) {
  const { outputFiles } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', target: 'es2022', external: ['cloudflare:*', 'node:*'], alias: { '@': process.cwd() } });
  const script = `${outputFiles[0]!.text}\nexport default { fetch: () => new Response() };`;
  const folder = mkdtempSync(join(tmpdir(), 'objects-'));
  const config = {
    name: 'store',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    manifest: { mainModule: 'worker.js', modulesRoot: '/', modules: { 'worker.js': { type: 'esm' as const, contents: script } } },
    env: { OBJECTS: { type: 'durable-object' as const, worker: 'store', exportName: className } },
    exports: { [className]: { type: 'durable-object' as const, storage: 'sqlite' as const } },
  };
  const start = () => new Miniflare({ workers: [{ config }], resourcePersistencePath: folder });
  let runtime = start();
  return {
    open: () => runtime.getDurableObjectNamespace('OBJECTS') as unknown as Promise<Namespace>,
    async restart() {
      await runtime.dispose();
      runtime = start();
    },
    async stop() {
      await runtime.dispose();
      rmSync(folder, { recursive: true, force: true });
    },
  };
}
