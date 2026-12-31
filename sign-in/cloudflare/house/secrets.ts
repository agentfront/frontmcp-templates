import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const shared = globalThis as { houseSecret?: string };

/** One process on your own computer makes up a secret when it has none. It is gone when that process ends. */
export const mainSecret = () => process.env.JWT_SECRET || (shared.houseSecret ??= randomBytes(32).toString('hex'));

/** Every other secret comes from `JWT_SECRET`, so there is only one to make and to keep. */
const secretFor = (purpose: string) => createHmac('sha256', mainSecret()).update(purpose).digest();

const [NONCE, TAG] = [12, 16];

/** Encrypts a text for one purpose. Only this app can open it, and only for the same purpose. */
export function seal(text: string, purpose: string): string {
  const nonce = randomBytes(NONCE);
  const cipher = createCipheriv('aes-256-gcm', secretFor(purpose), nonce);
  return Buffer.concat([nonce, cipher.update(text, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64url');
}

/** The text, or nothing when a single letter was changed. */
export function unseal(sealed: string, purpose: string): string | undefined {
  const bytes = Buffer.from(sealed, 'base64url');
  if (bytes.length <= NONCE + TAG) return undefined;
  const decipher = createDecipheriv('aes-256-gcm', secretFor(purpose), bytes.subarray(0, NONCE), { authTagLength: TAG });
  decipher.setAuthTag(bytes.subarray(-TAG));
  try {
    return decipher.update(bytes.subarray(NONCE, -TAG), undefined, 'utf8') + decipher.final('utf8');
  } catch {
    return undefined;
  }
}
