import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { listOperations } from '@/lib/api-operations';
import { writeOperationsFile } from '@/lib/operations-file';

const all = listOperations();

it('writes the file of this server for its own ticks', () => {
  const file = readFileSync('mcp/operations.ts', 'utf8').trim();
  expect(writeOperationsFile(all.filter(({ isServed }) => isServed))).toBe(file);
});

it('writes a file without the widget when its operation is not ticked, and an empty list for no ticks', () => {
  const file = writeOperationsFile(all.filter(({ id }) => id === 'cancelBooking'));
  expect(file).toContain("  cancelBooking: { name: 'cancel_booking' },");
  expect(file).not.toContain('freeRoomsWidget');
  expect(writeOperationsFile([])).toContain('= {};');
});
