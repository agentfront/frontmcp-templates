import { randomBytes } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';

import type { Ticket } from '@/mcp/tickets';

import { openStore } from './open-store';
import { asOf, decide, refund, refundedCents, type Decision, type Ledger, type RefundOutcome, type RefundRequest, type Step } from './rules';
import type { Store } from './store';

const MOST_ATTEMPTS = 60;

/** The refunds of one desk. Every change is saved in one step, or made again on what another call saved first. */
export class RefundDesk {
  constructor(
    private readonly store: Store,
    private readonly desk: string,
  ) {}

  refund(ticket: Ticket, cents: number): Promise<RefundOutcome> {
    const newId = `${ticket.id}-${randomBytes(6).toString('hex')}`;
    return this.change(ticket.id, (ledger) => refund(ledger, ticket, cents, newId, Date.now()));
  }

  decide(decision: Decision) {
    return this.change(ticketOf(decision.requestId), (ledger) => decide(ledger, decision, Date.now()));
  }

  async find(requestId: string): Promise<RefundRequest | undefined> {
    const ledger = parse(await this.store.read(this.desk, ticketOf(requestId)));
    const request = ledger.find(({ id }) => id === requestId);
    return request && asOf(request, Date.now());
  }

  /** The newest requests, whatever became of them. */
  async list(): Promise<RefundRequest[]> {
    const ledgers = await this.store.list(this.desk);
    const requests = ledgers.flatMap(parse).map((request) => asOf(request, Date.now()));
    return requests.sort((one, other) => other.createdAt - one.createdAt).slice(0, 100);
  }

  async refundedCents(ticketId: string): Promise<number> {
    return refundedCents(parse(await this.store.read(this.desk, ticketId)));
  }

  clear = () => this.store.clear(this.desk);

  private async change<Outcome>(ticketId: string, step: (ledger: Ledger) => Step<Outcome>): Promise<Outcome> {
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
      const before = await this.store.read(this.desk, ticketId);
      const ledger = parse(before);
      const next = step(ledger);
      if (next.ledger === ledger) return next.outcome;
      if (await this.store.save(this.desk, ticketId, before, JSON.stringify(next.ledger))) return next.outcome;
      await pause(Math.random() * 20 * Math.min(attempt + 1, 10));
    }
    throw new Error(`the refunds of ${ticketId} change too fast to save`);
  }
}

/** The desk with this id, or nothing when this deployment has no store. */
export function openDesk(desk: string): RefundDesk | undefined {
  const store = openStore();
  return store && new RefundDesk(store, desk);
}

const parse = (text: string | null): Ledger => (text ? (JSON.parse(text) as Ledger) : []);
/** A request's id starts with its ticket, so no second list is needed to find it. */
const ticketOf = (requestId: string) => requestId.slice(0, requestId.lastIndexOf('-'));
