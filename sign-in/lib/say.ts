import type { Letter } from '@/house/mailboxes';

export interface Mail {
  apartment: number;
  letters: Letter[];
}

export interface FullBoxes {
  full: { apartment: number; letters: number }[];
}

export const countLetters = (count: number) => `${count} ${count === 1 ? 'letter' : 'letters'}`;

/** "One, two and three." */
export const joinWords = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

const startSmall = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export function tellMail({ letters }: Mail): string {
  if (letters.length === 0) return 'Nothing today.';
  return `${countLetters(letters.length)}. ${letters.map(({ from, about }) => `${from}: ${startSmall(about)}`).join('. ')}.`;
}

export const tellFullBoxes = ({ full }: FullBoxes) => (full.length === 0 ? 'No mailbox is full.' : `Mailboxes ${joinWords(full.map(({ apartment }) => String(apartment)))} are full.`);

export const timeOf = (moment: number) => new Date(moment).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const inMilliseconds = (milliseconds: number) => `${Math.max(1, Math.round(milliseconds))}\u00a0ms`;
