import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { callTool } from '../helpers/observatory-page';

/** A Worker of its own, with its own data, so that it can be killed in the middle of the work. */
const dataDir = mkdtempSync(join(tmpdir(), 'long-tasks-'));
let server: ChildProcess;

async function startServer(url: string) {
  // Detached, so it has a process group of its own: Wrangler starts the runtime as another process
  server = spawn('npx', ['wrangler', 'dev', '--config', 'dist/server/wrangler.json', '--port', new URL(url).port, '--persist-to', dataDir], { detached: true, stdio: 'ignore' });
  await expect.poll(() => fetch(`${url}/icon.svg`).then(({ ok }) => ok, () => false), { timeout: 30_000 }).toBe(true);
}

function killServer() {
  const isGone = new Promise((resolve) => server.once('exit', resolve));
  process.kill(-server.pid!, 'SIGKILL');
  return isGone;
}

test.afterAll(async () => {
  await killServer();
  rmSync(dataDir, { recursive: true, force: true });
});

// Between two exposures, the engine of `wrangler dev` does not wake up by itself after a restart. The one of Cloudflare does
test('still asks after the server was killed, and the answer brings the work back', async ({ request, baseURL }) => {
  test.setTimeout(120_000);
  await startServer(baseURL!);
  const { structuredContent } = await callTool(request, 'take_picture', { target: 'whirlpool' });
  const { pictureId } = structuredContent as { pictureId: string };
  const look = async () => (await callTool(request, 'get_picture', { pictureId })).structuredContent as { exposures: number; status: string };
  await expect.poll(look, { timeout: 40_000 }).toMatchObject({ status: 'asking', exposures: 7 });

  await killServer();
  await startServer(baseURL!);
  expect(await look()).toMatchObject({ status: 'asking', exposures: 7 });
  expect((await callTool(request, 'answer_question', { pictureId, answer: 'wait' })).isError).not.toBe(true);
  await expect.poll(look, { timeout: 30_000 }).toMatchObject({ status: 'ready', exposures: 12 });
});
