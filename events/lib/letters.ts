import type { Letter } from './harbour-view';
import { signInPage } from './page-app';

const encoder = new TextEncoder();

async function seal(key: Uint8Array<ArrayBuffer>, text: string): Promise<string> {
  const imported = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', imported, encoder.encode(text));
  return `v1,${btoa(String.fromCharCode(...new Uint8Array(signature)))}`;
}

export interface Sent {
  headers: Record<string, string>;
  body: string;
  status: number;
}

async function send(headers: Record<string, string>, body: string): Promise<Sent> {
  const { inbox } = await signInPage();
  const response = await fetch(inbox.url, { method: 'POST', headers, body });
  return { headers, body, status: response.status };
}

/** A letter as a stranger could write it: everything is right, but the seal comes from a made-up secret. */
export async function sendForgery(data: Record<string, unknown>): Promise<Sent> {
  const id = `msg_${crypto.randomUUID().replaceAll('-', '')}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ eventId: `evt_${id.slice(4)}`, name: 'ship.arrived', timestamp: new Date().toISOString(), data });
  const signature = await seal(crypto.getRandomValues(new Uint8Array(32)), `${id}.${timestamp}.${body}`);
  return send({ 'content-type': 'application/json', 'webhook-id': id, 'webhook-timestamp': timestamp, 'webhook-signature': signature }, body);
}

/** The same letter with other words in it. The seal belongs to the old ones. */
export const sendChanged = ({ headers, body }: Letter) => send(headers, body.replace(/"cargo":"[^"]*"/, '"cargo":"nothing at all"'));

/** The same letter once more, as a server does when it did not hear an answer. */
export const sendAgain = ({ headers, body }: Letter) => send(headers, body);

/** The same letter with a right seal, but ten minutes old. */
export async function sendLate({ headers, body }: Letter): Promise<Sent> {
  const { inbox } = await signInPage();
  const key = Uint8Array.from(atob(inbox.secret.replace('whsec_', '')), (letter) => letter.charCodeAt(0));
  const [id, timestamp] = [`msg_${crypto.randomUUID().replaceAll('-', '')}`, String(Number(headers['webhook-timestamp']) - 600)];
  return send({ ...headers, 'webhook-id': id, 'webhook-timestamp': timestamp, 'webhook-signature': await seal(key, `${id}.${timestamp}.${body}`) }, body);
}
