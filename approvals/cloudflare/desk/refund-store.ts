import { DurableObject } from 'cloudflare:workers';

import { countInObject, type Counter } from '@/lib/count-tries';

import { LEDGERS_LISTED } from './store';

/**
 * What one desk remembers, in a small SQLite database of its own. Another object of this class has the sign-ins and the tries.
 * Cloudflare runs one copy of each, and nothing here waits, so two calls at the same moment can never both save.
 */
export class RefundStore extends DurableObject {
  private readonly sql = this.ctx.storage.sql;

  async read(ticketId: string): Promise<string | null> {
    return this.find(ticketId);
  }

  async save(ticketId: string, before: string | null, after: string, secondsToKeep?: number): Promise<boolean> {
    if (this.find(ticketId) !== before) return false;
    this.sql.exec('CREATE TABLE IF NOT EXISTS ledgers (ticket TEXT PRIMARY KEY, ledger TEXT NOT NULL)');
    // A replaced row moves to the end, so the order of the rows is the order of the changes
    this.sql.exec('INSERT OR REPLACE INTO ledgers VALUES (?, ?)', ticketId, after);
    if (secondsToKeep) await this.ctx.storage.setAlarm(Date.now() + secondsToKeep * 1_000);
    return true;
  }

  async list(): Promise<string[]> {
    if (!this.has('ledgers')) return [];
    const rows = this.sql.exec<{ ledger: string }>('SELECT ledger FROM ledgers ORDER BY rowid DESC LIMIT ?', LEDGERS_LISTED).toArray();
    return rows.map(({ ledger }) => ledger);
  }

  async clear(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }

  /** A visitor's desk is emptied some time after its last change. */
  override async alarm() {
    await this.clear();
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

  private find(ticketId: string): string | null {
    if (!this.has('ledgers')) return null;
    const [row] = this.sql.exec<{ ledger: string }>('SELECT ledger FROM ledgers WHERE ticket = ?', ticketId).toArray();
    return row?.ledger ?? null;
  }

  /** A desk that somebody only looked at writes nothing, so it leaves nothing behind. */
  private has(table: string): boolean {
    return this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", table).toArray().length > 0;
  }
}
