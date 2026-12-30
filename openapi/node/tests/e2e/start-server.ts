import { spawn } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';

import { name } from '../../package.json';
import { connect } from '../client';

const { SERVER_URL, TEST_PORT = '4320' } = process.env;

/** Starts the built server, as `npm start` does, and connects to it. With SERVER_URL it takes the server that runs there. */
export async function startServer() {
  const url = SERVER_URL ?? `http://localhost:${TEST_PORT}`;
  const env = { ...process.env, NODE_ENV: 'production', PORT: TEST_PORT };
  const server = SERVER_URL ? undefined : spawn(process.execPath, [`dist/node/${name}.bundle.js`], { env, stdio: 'ignore' });
  await waitUntilHealthy(url);
  const client = await connect(`${url}/mcp`);
  const stop = async () => {
    await client.close();
    server?.kill();
  };
  return { url, client, stop };
}

export type RunningServer = Awaited<ReturnType<typeof startServer>>;

async function waitUntilHealthy(url: string, triesLeft = 40): Promise<void> {
  const response = await fetch(`${url}/healthz`).catch(() => undefined);
  if (response?.ok) return;
  if (triesLeft === 0) throw new Error(`No healthy server at ${url}. Run npm run build first.`);
  await pause(200);
  return waitUntilHealthy(url, triesLeft - 1);
}
