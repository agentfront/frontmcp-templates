import { createHmac } from 'node:crypto';

interface Message {
  id: string;
  body: string;
  secret: string;
  /** How many seconds ago it was written. */
  age?: number;
}

/** Signs a letter as any server would, with nothing but the standard and Node.js. */
export function signWebhook({ id, body, secret, age = 0 }: Message): Record<string, string> {
  const timestamp = String(Math.floor(Date.now() / 1000) - age);
  const key = Buffer.from(secret.replace('whsec_', ''), 'base64');
  const seal = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64');
  return { 'webhook-id': id, 'webhook-timestamp': timestamp, 'webhook-signature': `v1,${seal}` };
}
