import { randomBytes } from 'node:crypto';

import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { memoryStore } from '@/desk/memory-store';
import { objectStore } from '@/desk/open-store';
import { RefundDesk } from '@/desk/refunds';
import type { RefundRequest } from '@/desk/rules';
import type { Store } from '@/desk/store';
import { connectInProcess } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';
import { findTicket } from '@/mcp/tickets';

import { runObject } from './helpers/workers-runtime';

const MINUTE = 60_000;
const ticket = findTicket('T-204')!;
const cheap = findTicket('T-118')!;
const other = findTicket('T-256')!;
const newDeskId = () => randomBytes(16).toString('hex');

const runtime = await runObject<Parameters<typeof objectStore>[0]>('desk/refund-store.ts', 'RefundStore');
afterAll(runtime.stop);

const stores: [string, Store][] = [
  ['memory', memoryStore],
  ['a Durable Object', objectStore(await runtime.open())],
];

describe.each(stores)('refunds kept in %s', (_name, store) => {
  let desk: RefundDesk;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    desk = new RefundDesk(store, newDeskId());
  });
  afterEach(() => void vi.useRealTimers());

  const later = (milliseconds: number) => vi.setSystemTime(Date.now() + milliseconds);

  async function hold(cents: number, held = ticket): Promise<RefundRequest> {
    const outcome = await desk.refund(held, cents);
    if (outcome.kind !== 'waiting') throw new Error(`expected it to wait, but it was ${outcome.kind}`);
    return outcome.request;
  }
  const sayYes = ({ id }: RefundRequest) => desk.decide({ requestId: id, isYes: true });
  const sayNo = ({ id }: RefundRequest, reason?: string) => desk.decide({ requestId: id, isYes: false, reason });
  const kindOf = async (cents: number, refunded = ticket) => (await desk.refund(refunded, cents)).kind;

  it('remembers a sign-in until it ends', async () => {
    const [key, short] = [newDeskId(), newDeskId()];
    await store.startSession(key, 60);
    await store.startSession(short, 1);
    expect(await store.hasSession(key)).toBe(true);
    expect(await store.hasSession(newDeskId())).toBe(false);
    later(1_100);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    expect([await store.hasSession(key), await store.hasSession(short)]).toEqual([true, false]);
    await store.endSession(key);
    expect(await store.hasSession(key)).toBe(false);
  });

  it('pays a small refund at once, and only once', async () => {
    expect(await kindOf(18_00, cheap)).toBe('paid');
    expect(await kindOf(18_00, cheap)).toBe('already-paid');
    expect(await desk.refundedCents(cheap.id)).toBe(18_00);
  });

  it('holds a large one, and pays it after a yes', async () => {
    const request = await hold(240_00);
    expect(await desk.refundedCents(ticket.id)).toBe(0);
    await sayYes(request);
    expect(await desk.refundedCents(ticket.id)).toBe(0);
    expect(await kindOf(240_00)).toBe('paid');
    expect(await desk.find(request.id)).toMatchObject({ status: 'paid', allowedBy: 'person' });
  });

  it('a yes belongs to one ticket and one amount', async () => {
    await sayYes(await hold(60_00));
    expect(await kindOf(60_01)).toBe('waiting');
    expect(await kindOf(200_00)).toBe('waiting');
    expect(await kindOf(60_00, other)).toBe('waiting');
    expect(await desk.refundedCents(ticket.id)).toBe(0);
    expect(await kindOf(60_00)).toBe('paid');
    expect(await desk.refundedCents(ticket.id)).toBe(60_00);
  });

  it('a yes is used up by the first of 20 calls at the same moment', async () => {
    await sayYes(await hold(160_00, other));
    const kinds = await Promise.all(Array.from({ length: 20 }, () => kindOf(160_00, other)));
    expect(kinds.filter((kind) => kind === 'paid')).toHaveLength(1);
    expect(kinds.filter((kind) => kind === 'already-paid')).toHaveLength(19);
    expect(await desk.refundedCents(other.id)).toBe(160_00);
  });

  it('20 different small refunds at the same moment stay under the limit together', async () => {
    const kinds = await Promise.all(Array.from({ length: 20 }, (_, index) => kindOf(9_00 + index)));
    expect(kinds.filter((kind) => kind === 'paid')).toHaveLength(5);
    expect(await desk.refundedCents(ticket.id)).toBeLessThanOrEqual(50_00);
  });

  it('20 equal questions at the same moment become one request', async () => {
    await Promise.all(Array.from({ length: 20 }, () => kindOf(240_00)));
    expect(await desk.list()).toHaveLength(1);
  });

  it('two small refunds do not get around the limit', async () => {
    expect(await kindOf(30_00)).toBe('paid');
    expect(await kindOf(20_00)).toBe('paid');
    expect(await kindOf(1)).toBe('waiting');
  });

  it('never pays more than the ticket cost', async () => {
    expect(await desk.refund(ticket, 240_01)).toEqual({ kind: 'too-much', leftCents: 240_00 });
    await sayYes(await hold(240_00));
    expect(await kindOf(40_00)).toBe('paid');
    expect(await desk.refund(ticket, 240_00)).toEqual({ kind: 'too-much', leftCents: 200_00 });
    expect(await desk.refundedCents(ticket.id)).toBe(40_00);
  });

  it('a question expires after 10 minutes, and can not be approved then', async () => {
    const request = await hold(240_00);
    later(10 * MINUTE - 1);
    expect(await desk.find(request.id)).toMatchObject({ status: 'waiting' });
    later(1);
    expect(await desk.find(request.id)).toMatchObject({ status: 'expired' });
    expect(await sayYes(request)).toMatchObject({ isDone: false, request: { status: 'expired' } });
    expect((await hold(240_00)).id).not.toBe(request.id);
  });

  it('a yes that nobody uses expires too', async () => {
    const request = await hold(240_00);
    await sayYes(request);
    later(10 * MINUTE);
    expect(await kindOf(240_00)).toBe('waiting');
    expect(await desk.refundedCents(ticket.id)).toBe(0);
  });

  it('a no can not become a yes, and the same call gets the same no', async () => {
    const request = await hold(240_00);
    await sayNo(request, 'Half is enough.');
    expect(await sayYes(request)).toMatchObject({ isDone: false, request: { status: 'refused' } });
    expect(await desk.refund(ticket, 240_00)).toMatchObject({ kind: 'refused', request: { id: request.id, reason: 'Half is enough.' } });
    expect(await desk.list()).toHaveLength(1);
    later(60 * MINUTE);
    expect((await hold(240_00)).id).not.toBe(request.id);
  });

  it('after a no, the ticket gets nothing without a person', async () => {
    await sayNo(await hold(240_00));
    expect(await kindOf(20_00)).toBe('waiting');
    expect(await desk.refundedCents(ticket.id)).toBe(0);
  });

  it('a no takes back a yes that was not used yet', async () => {
    const request = await hold(240_00);
    await sayYes(request);
    expect(await sayNo(request)).toMatchObject({ isDone: true });
    expect(await kindOf(240_00)).toBe('refused');
  });

  it('a yes and a no at the same moment have one winner', async () => {
    const request = await hold(240_00);
    await Promise.all([sayYes(request), sayYes(request), sayNo(request)]);
    expect(await desk.find(request.id)).toMatchObject({ status: 'refused' });
  });

  it('asks a person about one ticket at most five times in an hour', async () => {
    for (const cents of [100_00, 101_00, 102_00, 103_00, 104_00]) await sayNo(await hold(cents));
    expect(await kindOf(105_00)).toBe('asked-too-often');
    later(60 * MINUTE);
    expect(await kindOf(105_00)).toBe('waiting');
  });

  it('keeps one desk apart from another', async () => {
    const neighbour = new RefundDesk(store, newDeskId());
    const request = await hold(240_00);
    expect(await neighbour.find(request.id)).toBeUndefined();
    expect(await neighbour.decide({ requestId: request.id, isYes: true })).toMatchObject({ isDone: false, request: undefined });
    expect(await neighbour.list()).toEqual([]);
    expect(await desk.find(request.id)).toMatchObject({ status: 'waiting' });
  });

  it('starts again after it was emptied', async () => {
    await kindOf(20_00);
    await desk.clear();
    expect(await desk.list()).toEqual([]);
    expect(await kindOf(50_00)).toBe('paid');
  });
});

describe('after the Worker restarts', () => {
  it('still knows what was paid, which yes was not used, and who is signed in', async () => {
    const [deskId, key] = [newDeskId(), newDeskId()];
    const before = objectStore(await runtime.open());
    const desk = new RefundDesk(before, deskId);
    await desk.refund(cheap, 18_00);
    const held = await desk.refund(ticket, 240_00);
    if (held.kind !== 'waiting') throw new Error(held.kind);
    await desk.decide({ requestId: held.request.id, isYes: true });
    await before.startSession(key, 60);

    await runtime.restart();
    const store = objectStore(await runtime.open());
    const again = new RefundDesk(store, deskId);
    expect((await again.refund(cheap, 18_00)).kind).toBe('already-paid');
    expect((await again.refund(ticket, 240_00)).kind).toBe('paid');
    expect(await store.hasSession(key)).toBe(true);
  });

  it('counts tries together, also when they come at the same moment', async () => {
    const signIns = (await runtime.open()).getByName('sign-ins');
    const counters = [{ key: 'visitor', max: 5, seconds: 60 }, { key: 'everyone', max: 100, seconds: 60 }];
    const tries = await Promise.all(Array.from({ length: 12 }, () => signIns.count(counters)));
    expect(tries.filter((full) => full === -1)).toHaveLength(5);
    await runtime.restart();
    expect(await (await runtime.open()).getByName('sign-ins').count(counters)).toBe(0);
  });
});

describe('the tools', () => {
  let client: MCPClient;
  let deskId: string;

  beforeEach(async () => {
    deskId = newDeskId();
    client = await connectInProcess(deskId, 'https://trains.example');
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await client.close();
  });

  const call = (name: string, input: Record<string, unknown>) => client.callTool({ name, arguments: input });

  it('hold a large refund, say where a person can approve it, and pay after the yes', async () => {
    const held = (await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent as { requestId: string };
    expect(held).toMatchObject({
      status: 'waiting',
      summary: '€240 for T-204 waits for a person.',
      nextStep: expect.stringContaining('call the same tool again with the same input'),
      approvalPage: `https://trains.example/approvals/${held.requestId}`,
    });
    expect((await call('get_refund', { requestId: held.requestId })).structuredContent).toMatchObject({ status: 'waiting' });

    await new RefundDesk(memoryStore, deskId).decide({ requestId: held.requestId, isYes: true });
    expect((await call('get_refund', { requestId: held.requestId })).structuredContent).toMatchObject({ status: 'approved' });
    expect((await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent).toMatchObject({ status: 'paid' });
    expect((await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent).toMatchObject({ status: 'already_paid' });
    expect((await call('find_tickets', { text: 'T-204' })).structuredContent).toMatchObject({ tickets: [{ price: 240, refunded: 240 }] });
  });

  it('pay once when an AI app sends the same call 20 times at once', async () => {
    const held = (await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent as { requestId: string };
    await new RefundDesk(memoryStore, deskId).decide({ requestId: held.requestId, isYes: true });
    const answers = await Promise.all(Array.from({ length: 20 }, () => call('refund_ticket', { ticketId: 'T-204', amount: 240 })));
    const statuses = answers.map(({ structuredContent }) => (structuredContent as { status: string }).status);
    expect(statuses.filter((status) => status === 'paid')).toHaveLength(1);
    expect(statuses.filter((status) => status === 'already_paid')).toHaveLength(19);
  });

  it('tell the model why a person said no', async () => {
    const held = (await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent as { requestId: string };
    await new RefundDesk(memoryStore, deskId).decide({ requestId: held.requestId, isYes: false, reason: 'She took the next train.' });
    expect((await call('refund_ticket', { ticketId: 'T-204', amount: 240 })).structuredContent).toMatchObject({
      status: 'refused',
      reason: 'She took the next train.',
    });
  });

  it.each([
    ['zero', 0, 'more than zero'],
    ['a negative amount', -20, 'more than zero'],
    ['a part of a cent', 10.005, 'at most two decimals'],
    ['more than the ticket cost', 240.01, 'Only €240 is left'],
    ['a huge amount', 1e300, 'at most two decimals'],
  ])('refuse %s', async (_name, amount, reason) => {
    const answer = await call('refund_ticket', { ticketId: 'T-204', amount });
    expect(answer.isError).toBe(true);
    expect(JSON.stringify(answer.content)).toContain(reason);
  });

  it('count cents without rounding errors', async () => {
    expect((await call('refund_ticket', { ticketId: 'T-240', amount: 19.99 })).structuredContent).toMatchObject({ status: 'paid', amount: 19.99 });
    expect((await call('refund_ticket', { ticketId: 'T-240', amount: 22.51 })).structuredContent).toMatchObject({ status: 'paid' });
    expect((await call('find_tickets', { text: 'T-240' })).structuredContent).toMatchObject({ tickets: [{ refunded: 42.5 }] });
  });

  it.each([240, 18])('pay nothing in a Worker without its Durable Object: %i euros', async (amount) => {
    vi.stubEnv('NODE_ENV', 'production');
    const answer = await call('refund_ticket', { ticketId: 'T-204', amount });
    expect(answer.isError).toBe(true);
    expect(JSON.stringify(answer.content)).toContain('no store');
    vi.unstubAllEnvs();
    expect((await call('find_tickets', { text: 'T-204' })).structuredContent).toMatchObject({ tickets: [{ refunded: 0 }] });
  });

  it('say what to do about a ticket or a request that does not exist', async () => {
    expect(JSON.stringify(await call('refund_ticket', { ticketId: 'T-999', amount: 10 }))).toContain('Call find_tickets');
    expect(JSON.stringify(await call('get_refund', { requestId: 'T-204-000000000000' }))).toContain('no refund with this id');
  });
});

it('answers AI apps on an older MCP version too', async () => {
  const olderClient = await createMCPClient({
    protocolVersionDiscovery: false,
    transport: { type: 'http', url: 'http://localhost/desk/any/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init), newDeskId()) },
  });
  const { tools } = await olderClient.listTools();
  expect(tools.map(({ name }) => name).sort()).toEqual(['find_tickets', 'get_refund', 'refund_ticket']);
  await olderClient.close();
});
