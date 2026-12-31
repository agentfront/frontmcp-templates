import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { compiledWidgets } from './compiled-widgets.ts';

export default defineConfig({
  plugins: [compiledWidgets()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)), 'cloudflare:workers': fileURLToPath(new URL('tests/helpers/cloudflare-workers.ts', import.meta.url)) } },
  // Every test file starts an engine, so one after the other
  test: { include: ['tests/*.spec.ts'], testTimeout: 20_000, fileParallelism: false, env: { PICTURES_AN_HOUR: '100' } },
});
