import type { getWorld } from 'workflow/runtime';

type World = Awaited<ReturnType<typeof getWorld>>;
type Event = Awaited<ReturnType<World['events']['list']>>['data'][number];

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

const ENDED: Partial<Record<Event['eventType'], Status>> = { run_completed: 'ready', run_cancelled: 'cancelled', run_failed: 'failed' };

/** Reads what the engine wrote down. Everything a person hears about a picture comes from here. */
export function readLog(events: Event[], questionId?: string): { status: Status; exposures: number; log: LogEntry[] } {
  const startedAt = events[0]?.createdAt.getTime() ?? 0;
  const log: LogEntry[] = [];
  const steps = new Map<string, number>();
  let status: Status = 'working';

  const close = (entry: LogEntry | undefined, outcome: LogEntry['outcome'], at: number) => {
    if (entry?.outcome === 'running' || entry?.outcome === 'open') Object.assign(entry, { outcome, took: at - entry.at });
  };

  for (const event of events) {
    const at = event.createdAt.getTime() - startedAt;
    const id = event.correlationId ?? '';
    const latest = log.at(-1);
    if (event.eventType === 'step_started') {
      if (!steps.has(id)) steps.set(id, steps.size + 1);
      close(latest, 'failed', at);
      const number = steps.get(id)!;
      const attempt = log.filter((entry) => entry.what === 'exposure' && entry.number === number).length + 1;
      log.push({ what: 'exposure', number, attempt, outcome: 'running', at });
    }
    if (event.eventType === 'step_completed') close(latest, 'done', at);
    if (event.eventType === 'step_retrying' || event.eventType === 'step_failed') close(latest, 'failed', at);
    if (event.eventType === 'hook_created' && id !== questionId) log.push({ what: 'question', number: steps.size, attempt: 1, outcome: 'open', at });
    if (event.eventType === 'hook_received') close(latest, 'answered', at);
    if (event.eventType === 'hook_disposed') close(latest, 'unanswered', at);
    status = ENDED[event.eventType] ?? status;
    if (ENDED[event.eventType]) close(latest, 'unanswered', at);
  }
  if (status === 'working' && log.at(-1)?.outcome === 'open') status = 'asking';
  return { status, exposures: log.filter(({ outcome }) => outcome === 'done').length, log };
}
