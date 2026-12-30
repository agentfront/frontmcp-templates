import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      { extends: true, test: { name: 'source', include: ['tests/*.spec.ts'] } },
      { extends: true, test: { name: 'built', include: ['tests/e2e/*.spec.ts'] } },
    ],
  },
});
