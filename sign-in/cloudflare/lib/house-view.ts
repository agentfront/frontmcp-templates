import type { DemoId } from '@/house/demo-people';
import type { Missing } from '@/house/setup';

/** Whose key the page uses: one of the made-up people, or the visitor who signed in at a real provider. */
export type Holder = DemoId | 'me';

/** What a key says, without the key itself. */
export interface OpenedKey {
  /** The name in the key. A demo key has none. */
  name?: string;
  email?: string;
  isEmailChecked: boolean;
  /** The id of the person. */
  sub: string;
  /** The server it opens. */
  server: string;
  madeBy: string;
  madeAt: number;
  until: number;
  /** The first letters, to recognize it. */
  start: string;
  length: number;
}

export interface Person {
  holder: Holder;
  name: string;
  /** Missing for somebody who signed in, and is not on the list of the house. */
  apartment?: number;
  isCaretaker: boolean;
  key: OpenedKey;
}

/** What `/api/page` answers. */
export interface PageView {
  mode: 'demo' | 'provider';
  missing?: Missing;
  people: Person[];
}
