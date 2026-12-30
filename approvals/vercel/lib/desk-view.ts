import type { Mode } from '@/desk/access';
import type { Status } from '@/desk/rules';

/** A request as the approver sees it. Amounts are in cents. */
export interface RequestView {
  id: string;
  ticketId: string;
  passenger: string;
  trip: string;
  whatHappened: string;
  priceCents: number;
  cents: number;
  status: Status;
  createdAt: number;
  endsAt?: number;
  reason?: string;
  allowedBy?: 'limit' | 'person';
}

/** What `/api/desk` answers. `needs` says what is missing before this browser may see the desk. */
export type DeskView =
  | { mode: Mode; needs: 'desk' | 'password' }
  | { mode: Mode; needs?: undefined; hasStore: boolean; mcpPath: string; requests: RequestView[]; now: number };
