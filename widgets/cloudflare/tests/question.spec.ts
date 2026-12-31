import { isTextUIPart } from 'ai';
import { expect, it } from 'vitest';

import { isFromTheMap, readFromTheMap, withModelContext } from '@/lib/question';

it('sends what the map said before the question, and only when it said something', () => {
  const parts = withModelContext('Can we sit closer to the aisle?', '{"picked":["E8","E9"]}');
  expect(parts).toHaveLength(2);
  const [news, question] = parts.filter(isTextUIPart);
  expect(isFromTheMap(news!)).toBe(true);
  expect(readFromTheMap(news!)).toBe('{"picked":["E8","E9"]}');
  expect(isFromTheMap(question!)).toBe(false);
  expect(question!.text).toBe('Can we sit closer to the aisle?');
  expect(withModelContext('Hello', undefined)).toHaveLength(1);
});
