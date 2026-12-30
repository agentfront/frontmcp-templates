import { expect, it } from 'vitest';

import { sourcesOfTools } from '@/lib/source';

it('shows the code of the tools on the list', () => {
  const sources = sourcesOfTools();
  expect(sources.show_seats?.map(({ path }) => path)).toContain('mcp/tools/show-seats.ts');
  expect(sources.find_shows?.[0]).toMatchObject({ path: 'mcp/tools/find-shows.ts', code: expect.stringContaining("name: 'find_shows'") });
});
