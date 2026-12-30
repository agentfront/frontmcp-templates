import type { Ticket } from '@/mcp/tickets';

const MINUTE = 60_000;

/** What the AI may do alone, and how long a question, a yes and a no last. Change the numbers here. */
export const RULES = {
  /** The AI refunds up to this much for one ticket by itself, in cents. Above it, a person decides. */
  aloneCents: 50_00,
  /** A question waits this long for a person, and a yes waits this long to be used. */
  waitMilliseconds: 10 * MINUTE,
  /** A no holds this long: the same call gets the same no, and the ticket gets nothing without a person. */
  refusalMilliseconds: 60 * MINUTE,
  /** A person is asked about one ticket at most this often in an hour. */
  questionsAnHour: 5,
};

export type Status = 'waiting' | 'approved' | 'refused' | 'paid' | 'expired';

/** One refund: this ticket and this amount, and nothing else. */
export interface RefundRequest {
  id: string;
  ticketId: string;
  cents: number;
  status: Status;
  createdAt: number;
  /** When a question or a yes expires, or a no stops holding. */
  endsAt?: number;
  /** What the person who said no wrote. */
  reason?: string;
  /** Who let it through: the limit, or a person. */
  allowedBy?: 'limit' | 'person';
}

/** Everything that was asked about one ticket, oldest first. */
export type Ledger = RefundRequest[];

export type RefundOutcome =
  | { kind: 'paid' | 'already-paid' | 'waiting' | 'refused'; request: RefundRequest }
  | { kind: 'too-much'; leftCents: number }
  | { kind: 'asked-too-often' };

/** A step reads the ledger and gives a new one, or the same one when nothing changes. */
export interface Step<Outcome> {
  ledger: Ledger;
  outcome: Outcome;
}

const FINISHED_KEPT = 10;

/** The request as it is now: nobody has to be there for it to expire. */
export function asOf(request: RefundRequest, now: number): RefundRequest {
  const canExpire = request.status === 'waiting' || request.status === 'approved';
  return canExpire && now >= request.endsAt! ? { ...request, status: 'expired' } : request;
}

export const refundedCents = (ledger: Ledger) => ledger.reduce((total, { status, cents }) => total + (status === 'paid' ? cents : 0), 0);

/** Pays the refund, holds it for a person, or says why not. */
export function refund(ledger: Ledger, ticket: Ticket, cents: number, newId: string, now: number): Step<RefundOutcome> {
  const requests = ledger.map((request) => asOf(request, now));
  const same = requests.findLast((request) => request.cents === cents);
  const leftCents = ticket.priceCents - refundedCents(ledger);
  const isRefused = ({ status, endsAt }: RefundRequest) => status === 'refused' && now < endsAt!;

  if (same?.status === 'paid') return { ledger, outcome: { kind: 'already-paid', request: same } };
  if (cents > leftCents) return { ledger, outcome: { kind: 'too-much', leftCents } };
  if (same?.status === 'waiting') return { ledger, outcome: { kind: 'waiting', request: same } };
  if (same && isRefused(same)) return { ledger, outcome: { kind: 'refused', request: same } };
  if (same?.status === 'approved') {
    const paid: RefundRequest = { ...same, status: 'paid', endsAt: undefined, allowedBy: 'person' };
    return { ledger: replace(requests, paid), outcome: { kind: 'paid', request: paid } };
  }

  const request = { id: newId, ticketId: ticket.id, cents, createdAt: now };
  const isWithinLimit = refundedCents(ledger) + cents <= RULES.aloneCents;
  if (isWithinLimit && !requests.some(isRefused)) {
    const paid: RefundRequest = { ...request, status: 'paid', allowedBy: 'limit' };
    return { ledger: add(requests, paid), outcome: { kind: 'paid', request: paid } };
  }
  const questions = requests.filter(({ createdAt, allowedBy }) => allowedBy !== 'limit' && now - createdAt < 60 * MINUTE);
  if (questions.length >= RULES.questionsAnHour) return { ledger, outcome: { kind: 'asked-too-often' } };
  const waiting: RefundRequest = { ...request, status: 'waiting', endsAt: now + RULES.waitMilliseconds };
  return { ledger: add(requests, waiting), outcome: { kind: 'waiting', request: waiting } };
}

export interface Decision {
  requestId: string;
  isYes: boolean;
  reason?: string;
}

/** A person's yes or no. A yes needs a waiting request. A no also takes back a yes that was not used yet. */
export function decide(ledger: Ledger, { requestId, isYes, reason }: Decision, now: number): Step<{ isDone: boolean; request?: RefundRequest }> {
  const requests = ledger.map((request) => asOf(request, now));
  const request = requests.find(({ id }) => id === requestId);
  const canDecide = request?.status === 'waiting' || (request?.status === 'approved' && !isYes);
  if (!request || !canDecide) return { ledger, outcome: { isDone: false, request } };
  const decided: RefundRequest = isYes
    ? { ...request, status: 'approved', endsAt: now + RULES.waitMilliseconds }
    : { ...request, status: 'refused', endsAt: now + RULES.refusalMilliseconds, reason };
  return { ledger: replace(requests, decided), outcome: { isDone: true, request: decided } };
}

const replace = (ledger: Ledger, changed: RefundRequest) => ledger.map((request) => (request.id === changed.id ? changed : request));

/** Every paid refund stays, because the next one is counted on top of it. Of the others, the newest are enough. */
function add(ledger: Ledger, request: RefundRequest): Ledger {
  const dropped = new Set(ledger.filter(({ status }) => status !== 'paid').slice(0, -FINISHED_KEPT));
  return [...ledger.filter((earlier) => !dropped.has(earlier)), request];
}
