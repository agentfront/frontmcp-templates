import { env } from 'cloudflare:workers';

/** Every picture has an object of its own. */
export const pictureOf = (key: string) => env.PICTURES.getByName(key);

/** One object counts for everybody. */
export const starts = () => env.STARTS.getByName('all');

export async function endPicture(key: string, status: 'ready' | 'cancelled' | 'failed'): Promise<void> {
  await pictureOf(key).end(status);
  await starts().leave(key);
}
