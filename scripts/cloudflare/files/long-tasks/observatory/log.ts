export type Status = 'working' | 'asking' | 'ready' | 'cancelled' | 'failed';

export interface LogEntry {
  what: 'exposure' | 'question';
  /** The number of the exposure. */
  number: number;
  attempt: number;
  outcome: 'running' | 'done' | 'failed' | 'answered' | 'open' | 'unanswered';
  /** Milliseconds since the start of the work. */
  at: number;
  took?: number;
}

/** Ends the entry that is still open, if there is one. */
export function closeLatest(log: LogEntry[], outcome: LogEntry['outcome'], at: number) {
  const latest = log.at(-1);
  if (latest?.outcome === 'running' || latest?.outcome === 'open') Object.assign(latest, { outcome, took: at - latest.at });
}

/** How many exposures are done. A step can run twice, so each number counts once. */
export const countDone = (log: LogEntry[]) => new Set(log.filter(({ outcome }) => outcome === 'done').map(({ number }) => number)).size;
