import { expect } from '@playwright/test';

import { getKey, refreshKey, register, startAddress, readForm } from '../helpers/ai-app';
import { test } from '../helpers/house-page';

test('every step of a sign-in may land on another server', async ({ request, baseURL }, { project }) => {
  const [one, other] = [baseURL!, project.metadata.otherUrl as string];
  const { clientId } = await register(one);
  const { path, verifier } = startAddress(one, clientId);
  const page = await (await request.get(other + path)).text();
  const answer = await request.post(one + readForm(page).action, { headers: { origin: one }, form: { ...readForm(page).fields, person: 'theo' }, maxRedirects: 0 });
  const location = new Response(null, { headers: { location: answer.headers().location! } });
  const key = await getKey(other, clientId, location, verifier);
  const renewed = await refreshKey(one, clientId, key.refresh_token!);
  for (const [server, token] of [[one, key.access_token], [other, key.access_token], [other, renewed.access_token]]) {
    const headers = { accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` };
    const mail = await request.post(`${server}/mcp`, { headers, data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_mail', arguments: {} } } });
    expect(await mail.text()).toContain('Blue Note Records');
  }
});

test('the page signs in on one server, and asks the other', async ({ request, baseURL }, { project }) => {
  const [one, other] = [baseURL!, project.metadata.otherUrl as string];
  const headers = { origin: one };
  expect((await request.post(`${one}/api/page/sign-in`, { headers, data: { person: 'mia' } })).status()).toBe(200);
  const data = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_mail', arguments: {} } };
  const answer = await request.post(`${other}/api/page/mcp/mia`, { headers: { ...headers, accept: 'application/json, text/event-stream' }, data });
  expect(await answer.text()).toContain('Aunt Rosa');
});

test('both servers count the tries together', async ({ request, baseURL }, { project }) => {
  const headers = { 'x-real-ip': '203.0.113.77' };
  const statuses = [];
  for (let attempt = 0; attempt < 31; attempt++) statuses.push((await request.get(`${attempt % 2 ? baseURL : project.metadata.otherUrl}/oauth/authorize`, { headers })).status());
  expect(statuses.filter((status) => status === 429)).toHaveLength(1);
  expect(statuses.at(-1)).toBe(429);
});
