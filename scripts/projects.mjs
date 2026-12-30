import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const HOSTS = ['vercel', 'cloudflare', 'node', 'cli'];

/** Every project of every starter. A new folder is in it by itself. */
export const PROJECTS = readdirSync(ROOT)
  .sort()
  .flatMap((starter) => HOSTS.map((host) => ({ starter, host })))
  .filter(({ starter, host }) => existsSync(join(ROOT, starter, host, 'package.json')));
