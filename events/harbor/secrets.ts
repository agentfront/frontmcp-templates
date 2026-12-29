import { createHmac, randomBytes } from 'node:crypto';

const shared = globalThis as { harborSecret?: string };

/** One process on your own computer makes up a secret when it has none. It is gone when that process ends. */
export const mainSecret = (env: NodeJS.ProcessEnv = process.env) => env.JWT_SECRET ?? (shared.harborSecret ??= randomBytes(32).toString('hex'));

/** Every other secret comes from `JWT_SECRET`, so there is only one to make and to keep. */
export const secretFor = (purpose: string) => createHmac('sha256', mainSecret()).update(purpose).digest();
