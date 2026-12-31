import { DurableObject } from 'cloudflare:workers';

import { findLimit } from './limits';

const HOUR = 60 * 60 * 1000;

/** Knows every picture that started in the last hour. It counts and writes in one step, so two starts never get the same free place. */
export class StartCounter extends DurableObject {
  private readonly sql = this.ctx.storage.sql;

  /** Takes a place for a picture, or says which limit is reached. */
  async enter(key: string, now = Date.now()): Promise<string | null> {
    this.sql.exec('CREATE TABLE IF NOT EXISTS starts (key TEXT PRIMARY KEY, started_at INTEGER NOT NULL, is_over INTEGER NOT NULL DEFAULT 0)');
    this.sql.exec('DELETE FROM starts WHERE started_at <= ?', now - HOUR);
    const { ofThisHour, atWork } = this.sql.exec<{ ofThisHour: number; atWork: number }>('SELECT COUNT(*) AS ofThisHour, COUNT(*) FILTER (WHERE is_over = 0) AS atWork FROM starts').one();
    const limit = findLimit({ ofThisHour, atWork });
    if (!limit) this.sql.exec('INSERT INTO starts (key, started_at) VALUES (?, ?)', key, now);
    return limit ?? null;
  }

  /** The picture is over. It still counts for its hour. */
  async leave(key: string): Promise<void> {
    this.sql.exec('UPDATE starts SET is_over = 1 WHERE key = ?', key);
  }

  /** The picture never started, so it does not count at all. */
  async forget(key: string): Promise<void> {
    this.sql.exec('DELETE FROM starts WHERE key = ?', key);
  }
}
