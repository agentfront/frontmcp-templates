import { fileURLToPath } from 'node:url';

import { workflow } from '@workflow/vitest';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [workflow()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  // All test files share one engine, and its limits
  test: { include: ['tests/*.spec.ts'], testTimeout: 20_000, fileParallelism: false, env: { PICTURES_AN_HOUR: '100' } },
});
