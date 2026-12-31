import type { Resident } from './residents';

/**
 * DEMO: these people are made up, and anybody may sign in as any of them, without a password.
 * They are gone as soon as one of the SIGN_IN settings is there.
 */
export const demoPeople = [
  { id: 'mia', name: 'Mia', apartment: 2 },
  { id: 'theo', name: 'Theo', apartment: 4 },
  { id: 'olive', name: 'Olive', apartment: 1, isCaretaker: true },
] as const satisfies (Resident & { id: string; name: string })[];

export type DemoId = (typeof demoPeople)[number]['id'];
