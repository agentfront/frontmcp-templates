import { afterEach, expect, it, vi } from 'vitest';

import { orderShipped } from '@/guide/order-shipped';
import { sourceOfEvent, sourceOfGuide, sourcesOfTools } from '@/lib/source';

const SECRET = 'made-up-for-tests-only-0123456789';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('the backend the page teaches sends one signed request about one customer', async () => {
  vi.stubEnv('PUBLISH_SECRET', SECRET);
  const send = vi.fn().mockResolvedValue(Response.json({ eventId: 'evt_1', matched: 1 }, { status: 202 }));
  vi.stubGlobal('fetch', send);
  const { tellCustomer } = await import('@/guide/tell-customer');
  await tellCustomer({ id: 'A-17', customerId: 'customer-1', carrier: 'Pigeon', arrivesOn: '2027-01-02' });
  const request = send.mock.calls[0]![0] as Request;
  expect(request.url).toBe('https://your-app.vercel.app/events/publish');
  expect(request.headers.get('x-frontmcp-signature')).toMatch(/^v1=[0-9a-f]{64}$/);
  expect(await request.json()).toMatchObject({ name: 'order.shipped', audience: { sub: 'customer-1' }, data: { orderId: 'A-17' } });
});

it('the inbox the page teaches writes to Slack, and asks for the letter again when Slack fails', async () => {
  const { randomBytes } = await import('node:crypto');
  const { signWebhook } = await import('./helpers/sign-webhook');
  const secret = `whsec_${randomBytes(32).toString('base64')}`;
  vi.stubEnv('INBOX_SECRET', secret);
  vi.stubEnv('SLACK_WEBHOOK_URL', 'https://hooks.example/made-up');
  const send = vi.fn().mockResolvedValueOnce(new Response()).mockResolvedValueOnce(new Response(null, { status: 500 }));
  vi.stubGlobal('fetch', send);
  const { POST } = await import('@/guide/slack-inbox');
  const body = JSON.stringify({ eventId: 'evt_1', name: 'order.shipped', timestamp: new Date().toISOString(), data: { orderId: 'A-17' } });
  const bring = (id: string, key = secret) => POST(new Request('https://app.example/inbox', { method: 'POST', body, headers: signWebhook({ id, body, secret: key }) }));

  expect((await bring('msg_1')).status).toBe(200);
  expect(send.mock.calls[0]![1].body).toContain('order.shipped');
  expect((await bring('msg_2')).status).toBeGreaterThanOrEqual(500);
  expect((await bring('msg_3', `whsec_${randomBytes(32).toString('base64')}`)).status).toBe(401);
  expect(send).toHaveBeenCalledTimes(2);
});

it('the wake-up call the page teaches answers only Vercel, and tells nobody anything', async () => {
  const { GET } = await import('@/guide/send-again');
  const wake = (authorization: string) => GET(new Request('https://app.example/api/send-again', { headers: { authorization } }));
  expect((await wake('Bearer undefined')).status).toBe(401);
  vi.stubEnv('CRON_SECRET', SECRET);
  expect((await wake('Bearer a guess')).status).toBe(401);
  expect((await wake(`Bearer ${SECRET}`)).status).toBe(200);
});

it('shows the code as it is', () => {
  expect(orderShipped).toBeDefined();
  expect(sourceOfEvent().code).toContain("name: 'ship.arrived'");
  expect(sourcesOfTools().get_ship!.code).toContain('class GetShipTool');
  expect(sourceOfGuide('order-shipped.ts', 'mcp/events/order-shipped.ts')).toMatchObject({ path: 'mcp/events/order-shipped.ts', code: expect.stringContaining('orderShipped') });
});
