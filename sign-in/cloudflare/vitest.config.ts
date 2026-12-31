import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)), 'next/server': 'vinext/shims/server', 'cloudflare:workers': fileURLToPath(new URL('tests/helpers/cloudflare-workers.ts', import.meta.url)) } },
  test: { include: ['tests/*.spec.ts'] },
});
