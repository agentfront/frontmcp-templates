import type { CallToolResult } from '@ai-sdk/mcp';
import { env } from 'cloudflare:workers';
import { beforeEach } from 'vitest';

import type { Report } from '@/lib/my-picture';
import { connectInProcess } from '@/lib/server-tools';
import { textOf } from '@/lib/tool-info';
import { cancelPicture } from '@/observatory/pictures';

import { setSky } from './engine';

export interface Answer<Data> {
  isError: boolean;
  says: string;
  data?: Data;
  hasImage: boolean;
}

const read = <Data>(result: CallToolResult): Answer<Data> => ({
  isError: result.isError === true,
  says: textOf(result),
  data: result.structuredContent as Data | undefined,
  hasImage: JSON.stringify(result.content ?? []).includes('"type":"image"'),
});

// In a Worker every request has this, and FrontMCP then believes the address that Cloudflare names
Object.defineProperty(Request.prototype, 'cf', { get: () => ({}), configurable: true });

beforeEach(() => setSky());

let addresses = 0;
const started = new Set<string>();

/** An AI app of one person, with an address of its own. */
export async function openApp({ showsWidgets = true, telescope = 'quick', address = `203.0.113.${++addresses}` } = {}) {
  const client = await connectInProcess({ showsWidgets, headers: { 'x-telescope': telescope, 'cf-connecting-ip': address } });
  const call = async <Data>(name: string, input: object) => read<Data>(await client.callTool({ name, arguments: { ...input } }));
  const app = {
    client,
    call,
    async take(input: object = {}) {
      const answer = await call<{ pictureId: string; summary: string; secondsLeft: number }>('take_picture', { target: 'whirlpool', ...input });
      if (answer.data) started.add(answer.data.pictureId);
      return answer;
    },
    get: (pictureId: unknown) => call<Report & { pictureId: string }>('get_picture', { pictureId }),
    watch: (pictureId: unknown, have = 0) => call<Report>('watch_picture', { pictureId, have }),
    answer: (pictureId: unknown, answer: unknown) => call<{ summary: string }>('answer_question', { pictureId, answer }),
    cancel: (pictureId: unknown) => call<Report>('cancel_picture', { pictureId }),
    start: async () => (await app.take()).data!.pictureId,
  };
  return app;
}

type App = Awaited<ReturnType<typeof openApp>>;

/** Looks again and again, until the picture says what the test wants to see. */
export async function runUntil(app: App, pictureId: string, isThere: (report: Report) => boolean): Promise<Report> {
  for (let tries = 0; tries < 400; tries++) {
    const { data } = await app.watch(pictureId, 99);
    if (isThere(data!)) return data!;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('The picture never got there.');
}

/** The next test begins with an idle telescope, and with no picture in its hour. */
export async function cancelEverything() {
  await Promise.all([...started].map(cancelPicture));
  await env.STARTS.getByName('all').enter('the next hour', Date.now() + 2 * 60 * 60 * 1000);
  await env.STARTS.getByName('all').forget('the next hour');
  started.clear();
}
