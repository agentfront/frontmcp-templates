import { createServer } from 'node:http';

import { Redis } from 'ioredis';

/** Upstash's REST address in front of a normal Redis: a command is a JSON array, and `/pipeline` takes many. */
export function serveUpstash(redisUrl: string, port: number) {
  const redis = new Redis(redisUrl);

  async function run([command, ...rest]: [string, ...(string | number)[]]) {
    try {
      return { result: await redis.call(command, ...rest) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const body = JSON.parse(Buffer.concat(chunks).toString() || '["PING"]');
    const answer = request.url === '/pipeline' ? await Promise.all(body.map(run)) : await run(body);
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(answer));
  });
  server.listen(port);
  return { redis, close: () => Promise.all([redis.quit(), new Promise((resolve) => server.close(resolve))]) };
}

const [, , redisUrl, port] = process.argv;
if (import.meta.main && redisUrl) serveUpstash(redisUrl, Number(port));
