import { createMCPClient } from '@ai-sdk/mcp';
import { describe, expect, it } from 'vitest';

import { connectInProcess, describeTools } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';

import { openApp } from './helpers/people';

const namesOf = async (showsWidgets: boolean) => (await (await connectInProcess(undefined, showsWidgets)).listTools()).tools.map(({ name }) => name).sort();

describe('what a model and a page get', () => {
  it('lists the tools of the page only for an app that shows widgets', async () => {
    expect(await namesOf(true)).toEqual(['find_shows', 'hold_seats', 'release_seats', 'show_seats']);
    expect(await namesOf(false)).toEqual(['find_shows', 'show_seats']);
  });

  it('gives the model only the tools that are for it', async () => {
    expect((await describeTools()).map(({ name }) => name)).toEqual(['show_seats', 'find_shows']);
  });

  it('knows no such tool when an app without widgets calls it', async () => {
    const app = await openApp(undefined, false);
    await expect(app.hold(['D6'])).rejects.toThrow('not found');
  });

  it('answers AI apps on an older MCP version too', async () => {
    const client = await createMCPClient({ protocolVersionDiscovery: false, transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init)) } });
    const { structuredContent } = await client.callTool({ name: 'find_shows', arguments: {} });
    expect(structuredContent).toMatchObject({ seatsInHall: 80, shows: [{ showId: 'tempest', freeSeats: 29 }, { showId: 'dream', freeSeats: 8 }, { showId: 'hamlet', freeSeats: 58 }] });
  });
});

describe('the answer in words', () => {
  it('says how many are free and where to sit, and lists no wall of seats', async () => {
    const { data } = await (await openApp(undefined, false)).show();
    expect(data?.summary).toBe('The Tempest, Friday, 7:30 pm: 29 of 80 seats are free, 4 front (€42), 13 middle (€34), 12 back (€24). Best for 2 together: D6 and D7 at the aisle; E2 and E3; E8 and E9.');
    expect(data?.nextStep).toContain('this app does not show it');
  });

  it('tells a model with a seat map that the person picks', async () => {
    const { data } = await (await openApp()).show();
    expect(data?.nextStep).toContain('You can not hold seats');
  });

  it('marks the best seats for a wish, and says so when there are none', async () => {
    const app = await openApp();
    expect((await app.show({ people: 2, mark: 'aisle' })).data).toMatchObject({ picked: ['D6', 'D7'], summary: expect.stringContaining('Marked on the map: D6 and D7 at the aisle.') });
    const full = await app.show({ showId: 'dream', people: 4, mark: 'stage' });
    expect(full.data).toMatchObject({ picked: [], summary: expect.stringContaining('There are no 4 free seats next to each other.') });
  });

  it('counts a held seat as taken for everybody else', async () => {
    const app = await openApp();
    expect((await app.hold(['D6', 'D7'])).data?.rows[3]).toBe('xx.xx..xxx');
    expect((await app.show()).data?.summary).toContain('27 of 80 seats are free');
  });
});

describe('the widget', () => {
  it('is one page with everything in it, and asks no other address', async () => {
    const [tool] = await describeTools();
    const { contents } = await (await connectInProcess()).readResource({ uri: tool!.widgetUri! });
    const page = contents[0] as { mimeType: string; text: string };
    expect(page.mimeType).toBe('text/html;profile=mcp-app');
    expect(page.text).toContain('Pick up to');
    expect(page.text).toContain('Give back');
    expect(page.text.length).toBeLessThan(400_000);
    const withoutPolicy = page.text.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
    expect(withoutPolicy).not.toMatch(/(src|href)="https?:/);
    expect(withoutPolicy).not.toMatch(/esm\.sh|unpkg|jsdelivr|cdnjs/);
  });
});
