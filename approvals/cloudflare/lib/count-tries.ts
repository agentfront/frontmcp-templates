import type { SqlStorage } from '@cloudflare/workers-types';

export interface Counter {
  key: string;
  max: number;
  seconds: number;
}

/** Counts one try on every counter, or on none. Answers with the index of the first full counter, or -1. */
export type CountTries = (counters: Counter[]) => Promise<number>;

/** Runs inside a Durable Object. Nothing here waits, so many tries at once can't slip through. */
export function countInObject(sql: SqlStorage, counters: Counter[], now = Date.now()): number {
  sql.exec('CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, count INTEGER NOT NULL, ends_at INTEGER NOT NULL)');
  sql.exec('DELETE FROM tries WHERE ends_at <= ?', now);
  const countOf = (key: string) => sql.exec<{ count: number }>('SELECT count FROM tries WHERE key = ?', key).toArray()[0]?.count ?? 0;
  const full = counters.findIndex(({ key, max }) => countOf(key) >= max);
  if (full !== -1) return full;
  for (const { key, seconds } of counters) {
    sql.exec('INSERT INTO tries VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET count = count + 1', key, now + seconds * 1_000);
  }
  return -1;
}

/** For the tests that run in Node.js. */
export function countInMemory(): CountTries {
  const counts = new Map<string, number>();
  return async (counters) => {
    const full = counters.findIndex(({ key, max }) => (counts.get(key) ?? 0) >= max);
    if (full === -1) for (const { key } of counters) counts.set(key, (counts.get(key) ?? 0) + 1);
    return full;
  };
}
