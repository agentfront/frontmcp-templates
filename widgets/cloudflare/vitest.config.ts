import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { compiledWidgets } from './compiled-widgets.ts';

export default defineConfig({
  plugins: [compiledWidgets()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)), 'cloudflare:workers': fileURLToPath(new URL('tests/helpers/cloudflare-workers.ts', import.meta.url)) } },
  test: { include: ['tests/*.spec.ts'] },
});
