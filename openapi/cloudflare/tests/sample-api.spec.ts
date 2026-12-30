import { expect, it } from 'vitest';

import { connectInProcess } from '@/lib/server-tools';

it('answers from the sample API without a network request', async () => {
  const client = await connectInProcess();
  const result = await client.callTool({ name: 'get_room', arguments: { roomId: 'attic' } });
  await client.close();
  expect(result.structuredContent).toMatchObject({ status: 200, data: { id: 'attic' } });
});
