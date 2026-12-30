import type { CallToolResult } from '@ai-sdk/mcp';
import { getHookByToken, getRun } from 'workflow/api';
import { getWorld } from 'workflow/runtime';

import type { Report } from '@/lib/my-picture';
import { connectInProcess } from '@/lib/server-tools';
import { textOf } from '@/lib/tool-info';
import { keyOf } from '@/observatory/pictures';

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

let addresses = 0;

/** An AI app of one person, with an address of its own. */
export async function openApp({ showsWidgets = true, telescope = 'quick', address = `203.0.113.${++addresses}` } = {}) {
  const client = await connectInProcess({ showsWidgets, headers: { 'x-telescope': telescope, 'x-forwarded-for': address } });
  const call = async <Data>(name: string, input: object) => read<Data>(await client.callTool({ name, arguments: { ...input } }));
  const app = {
    client,
    call,
    take: (input: object = {}) => call<{ pictureId: string; summary: string; secondsLeft: number }>('take_picture', { target: 'whirlpool', ...input }),
    get: (pictureId: unknown) => call<Report & { pictureId: string }>('get_picture', { pictureId }),
    watch: (pictureId: unknown, have = 0) => call<Report>('watch_picture', { pictureId, have }),
    answer: (pictureId: unknown, answer: unknown) => call<{ summary: string }>('answer_question', { pictureId, answer }),
    cancel: (pictureId: unknown) => call<Report>('cancel_picture', { pictureId }),
    start: async () => (await app.take()).data!.pictureId,
  };
  return app;
}

type App = Awaited<ReturnType<typeof openApp>>;

/** Skips every wait of the telescope, until the picture says what the test wants to see. */
export async function runUntil(app: App, pictureId: string, isThere: (report: Report) => boolean): Promise<Report> {
  const { runId } = await getHookByToken(keyOf(pictureId));
  for (let tries = 0; tries < 400; tries++) {
    const { data } = await app.watch(pictureId, 99);
    if (isThere(data!)) return data!;
    if (data!.status === 'working') await skipWaits(runId);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('The picture never got there.');
}

/** Ends every open wait of a run, also the 10 minutes of its question. */
export const skipWaits = (runId: string) => getRun(runId).wakeUp();
export const runOf = async (pictureId: string) => (await getHookByToken(keyOf(pictureId))).runId;

export async function cancelEverything() {
  const { runs } = await getWorld();
  const { data } = await runs.list({ pagination: { limit: 200 }, resolveData: 'none' });
  await Promise.all(data.filter(({ status }) => status === 'pending' || status === 'running').map(({ runId }) => getRun(runId).cancel()));
}
