import { DurableObject } from 'cloudflare:workers';

import { countInObject, type Counter } from '@/lib/count-tries';

import { HARBOR_SECONDS, LETTERS_KEPT } from './store';

/**
 * What the page remembers about one harbor, in a small SQLite database of its own. Another object of this class has the sign-ins and the tries.
 * Cloudflare runs one copy of each, and nothing here waits before it wrote, so the same ship can never come in twice.
 */
export class HarborStore extends DurableObject {
  private readonly sql = this.ctx.storage.sql;

  async arrivals(): Promise<string[]> {
    if (!this.has('arrivals')) return [];
    return this.textsOf('SELECT text FROM arrivals ORDER BY rowid');
  }

  async arrive(ship: string, arrival: string): Promise<boolean> {
    this.sql.exec('CREATE TABLE IF NOT EXISTS arrivals (ship TEXT PRIMARY KEY, text TEXT NOT NULL)');
    const { rowsWritten } = this.sql.exec('INSERT OR IGNORE INTO arrivals VALUES (?, ?)', ship, arrival);
    await this.keepAnHour();
    return rowsWritten > 0;
  }

  async updateArrival(ship: string, arrival: string): Promise<void> {
    if (this.has('arrivals')) this.sql.exec('UPDATE arrivals SET text = ? WHERE ship = ?', arrival, ship);
  }

  async leave(ship: string): Promise<void> {
    if (this.has('arrivals')) this.sql.exec('DELETE FROM arrivals WHERE ship = ?', ship);
  }

  async keepLetter(id: string, letter: string): Promise<boolean> {
    this.sql.exec('CREATE TABLE IF NOT EXISTS letters (id TEXT PRIMARY KEY, text TEXT NOT NULL)');
    const { rowsWritten } = this.sql.exec('INSERT OR IGNORE INTO letters VALUES (?, ?)', id, letter);
    this.sql.exec('DELETE FROM letters WHERE rowid NOT IN (SELECT rowid FROM letters ORDER BY rowid DESC LIMIT ?)', LETTERS_KEPT);
    await this.keepAnHour();
    return rowsWritten > 0;
  }

  async letters(): Promise<string[]> {
    if (!this.has('letters')) return [];
    return this.textsOf('SELECT text FROM letters ORDER BY rowid DESC');
  }

  async clear(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }

  override alarm() {
    return this.clear();
  }

  async startSession(key: string, seconds: number): Promise<void> {
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, ends_at INTEGER NOT NULL)');
    this.sql.exec('DELETE FROM sessions WHERE ends_at <= ?', Date.now());
    this.sql.exec('INSERT OR REPLACE INTO sessions VALUES (?, ?)', key, Date.now() + seconds * 1_000);
  }

  async hasSession(key: string): Promise<boolean> {
    return this.has('sessions') && this.sql.exec('SELECT 1 FROM sessions WHERE key = ? AND ends_at > ?', key, Date.now()).toArray().length > 0;
  }

  async endSession(key: string): Promise<void> {
    if (this.has('sessions')) this.sql.exec('DELETE FROM sessions WHERE key = ?', key);
  }

  async count(counters: Counter[]): Promise<number> {
    return countInObject(this.sql, counters);
  }

  /** A harbor is emptied an hour after its last change. */
  private keepAnHour = () => this.ctx.storage.setAlarm(Date.now() + HARBOR_SECONDS * 1_000);

  private textsOf = (query: string) => this.sql.exec<{ text: string }>(query).toArray().map(({ text }) => text);

  /** A harbor that somebody only looked at writes nothing, so it leaves nothing behind. */
  private has(table: string): boolean {
    return this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", table).toArray().length > 0;
  }
}
