import { expect, it } from 'vitest';

import { sourcesOfTools } from '@/lib/source';

it('shows the code of the tools on the list', () => {
  const sources = sourcesOfTools();
  expect(sources.take_picture?.map(({ path }) => path)).toEqual(['mcp/tools/take-picture.ts', 'workflows/take-picture.ts']);
  expect(sources.get_picture?.[0]).toMatchObject({ path: 'mcp/tools/get-picture.ts', code: expect.stringContaining("name: 'get_picture'") });
});
