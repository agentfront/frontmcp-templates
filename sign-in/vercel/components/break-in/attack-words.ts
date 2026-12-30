import type { Attack } from '@/house/attacks';
import type { Holder } from '@/lib/house-view';

interface Words {
  title: (attacker: Holder) => string;
  /** One reason why it does not work. */
  why: string;
}

export const ATTACK_WORDS: Record<Attack, Words> = {
  'no-key': { title: () => 'Come without a key', why: 'There is no key on this request. The server answers 401, and says where to sign in.' },
  'changed-name': { title: () => 'Write another name on your key', why: 'The key now names the caretaker. But its seal belongs to the old words, and only the server can make a new one.' },
  'other-server': { title: () => 'Bring a key for another house', why: 'This key has a good seal. But it was made for another server, and a key opens only the one it names.' },
  'old-key': { title: () => 'Use yesterday’s key', why: 'This key has a good seal too, but its time is over. A key that somebody finds later opens nothing.' },
  neighbor: { title: (attacker) => (attacker === 'mia' ? 'Ask for Theo’s mail' : 'Ask for your neighbor’s mail'), why: 'The key is good, but the tool has no place to write whose mail you want. It comes from the key, and from nowhere else.' },
  'hidden-tool': { title: () => 'Call the caretaker’s tool', why: 'You know its name, and the server still says there is no such tool. So nobody even learns that it exists.' },
};
