import { DurableObject } from 'cloudflare:workers';

import type { CloudAnswer, Progress } from '@/workflows/take-picture';

import { closeLatest, countDone, type LogEntry, type Status } from './log';
import type { TargetId } from './targets';

/** What stays the same from the start of a picture to its end. */
export interface About {
  target: TargetId;
  secondsBetween: number;
}

export interface Picture extends About {
  status: Status;
  exposures: number;
  log: LogEntry[];
}

interface Notes {
  about: About;
  startedAt: number;
  status: Exclude<Status, 'asking'>;
  log: LogEntry[];
  /** The first answer to the question. */
  answer?: CloudAnswer;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Everything a person hears about one picture. The steps write it down as they go, because a Worker can only read the engine's own log one entry at a time.
 * Nothing here waits between looking and writing, so two answers at the same moment can never both count.
 */
export class PictureStore extends DurableObject {
  private readonly kept = this.ctx.storage.kv;

  async open(about: About): Promise<void> {
    this.kept.put<Notes>('notes', { about, startedAt: Date.now(), status: 'working', log: [] });
    await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  /** A picture is deleted a day after its start. */
  override alarm() {
    return this.ctx.storage.deleteAll();
  }

  async read(): Promise<Picture | null> {
    const notes = this.kept.get<Notes>('notes');
    if (!notes) return null;
    const { about, log } = notes;
    const isAsking = notes.status === 'working' && log.at(-1)?.outcome === 'open';
    return { ...about, status: isAsking ? 'asking' : notes.status, exposures: countDone(log), log };
  }

  /** The newest stack of exposures. */
  async readStack(): Promise<Progress | null> {
    return this.kept.get<Progress>('progress') ?? null;
  }

  async beginExposure(number: number): Promise<void> {
    this.change(({ log }, at) => {
      // Still open: its server was gone before it could say how it ended
      closeLatest(log, 'failed', at);
      const attempt = log.filter((entry) => entry.what === 'exposure' && entry.number === number).length + 1;
      log.push({ what: 'exposure', number, attempt, outcome: 'running', at });
    });
  }

  async failExposure(): Promise<void> {
    this.change(({ log }, at) => closeLatest(log, 'failed', at));
  }

  async endExposure(progress: Progress): Promise<void> {
    this.change(({ log }, at) => {
      closeLatest(log, 'done', at);
      this.kept.put('progress', progress);
    });
  }

  async ask(): Promise<void> {
    this.change(({ log }, at) => {
      if (log.some(({ what }) => what === 'question')) return;
      log.push({ what: 'question', number: countDone(log), attempt: 1, outcome: 'open', at });
    });
  }

  /** Keeps the first answer to an open question, and says which one that is. Null means that nothing was asked, or that it is too late. */
  async answer(answer: CloudAnswer): Promise<CloudAnswer | null> {
    const first = this.change((notes, at) => {
      if (notes.log.at(-1)?.outcome !== 'open') return notes.answer;
      closeLatest(notes.log, 'answered', at);
      return (notes.answer = answer);
    });
    return first ?? null;
  }

  /** The answer that counts. Without one, the work stops with what is there. */
  async closeQuestion(): Promise<CloudAnswer> {
    const answer = this.change((notes, at) => {
      closeLatest(notes.log, 'unanswered', at);
      return (notes.answer ??= 'stop');
    });
    return answer ?? 'stop';
  }

  async end(status: 'ready' | 'cancelled' | 'failed'): Promise<void> {
    this.change((notes, at) => {
      closeLatest(notes.log, status === 'failed' ? 'failed' : 'unanswered', at);
      notes.status = status;
    });
  }

  /** Work that is over does not change any more, also when a step of it comes in late. */
  private change<Result>(edit: (notes: Notes, at: number) => Result): Result | undefined {
    const notes = this.kept.get<Notes>('notes');
    if (notes?.status !== 'working') return undefined;
    const result = edit(notes, Date.now() - notes.startedAt);
    this.kept.put('notes', notes);
    return result;
  }
}
