import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { callTool } from '../helpers/observatory-page';

/** A server of its own, with its own data, so that it can be killed in the middle of the work. */
const dataDir = mkdtempSync(join(tmpdir(), 'long-tasks-'));
let server: ChildProcess;

async function startServer(url: string) {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', new URL(url).port], { env: { ...process.env, WORKFLOW_TARGET_WORLD: 'local', WORKFLOW_LOCAL_DATA_DIR: dataDir }, stdio: 'ignore' });
  await expect.poll(() => fetch(`${url}/icon.svg`).then(({ ok }) => ok, () => false), { timeout: 20_000 }).toBe(true);
}

function killServer() {
  const isGone = new Promise((resolve) => server.once('exit', resolve));
  server.kill('SIGKILL');
  return isGone;
}

test.afterAll(async () => {
  await killServer();
  rmSync(dataDir, { recursive: true, force: true });
});

test('goes on after the server was killed, and repeats nothing', async ({ request, baseURL }) => {
  test.setTimeout(90_000);
  await startServer(baseURL!);
  const { structuredContent } = await callTool(request, 'take_picture', { target: 'whirlpool' });
  const { pictureId } = structuredContent as { pictureId: string };
  const look = async () => (await callTool(request, 'get_picture', { pictureId })).structuredContent as { exposures: number; status: string };
  await expect.poll(async () => (await look()).exposures, { timeout: 25_000 }).toBeGreaterThanOrEqual(2);
  const before = (await look()).exposures;

  await killServer();
  await startServer(baseURL!);
  expect(await look()).toMatchObject({ status: 'working', exposures: before });
  await expect.poll(async () => (await look()).exposures, { timeout: 25_000 }).toBe(before + 1);
});
