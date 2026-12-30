import { isTextUIPart } from 'ai';
import { expect, it } from 'vitest';

import { isFromThePicture, readFromThePicture, withModelContext } from '@/lib/question';

it('sends what the picture said before the question, and only when it said something', () => {
  const parts = withModelContext('What do you see?', '{"status":"ready"}');
  expect(parts).toHaveLength(2);
  const [news, question] = parts.filter(isTextUIPart);
  expect(isFromThePicture(news!)).toBe(true);
  expect(readFromThePicture(news!)).toBe('{"status":"ready"}');
  expect(isFromThePicture(question!)).toBe(false);
  expect(withModelContext('Hello', undefined)).toHaveLength(1);
});
