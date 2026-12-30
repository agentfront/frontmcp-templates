import type { RefundAnswer } from '@/mcp/refund-answer';

const STATUSES: Record<RefundAnswer['status'] | 'failed', { name: string; color: string }> = {
  waiting: { name: 'Waits for you', color: 'bg-ask-soft text-ask' },
  approved: { name: 'Approved', color: 'bg-accent-soft text-accent-strong' },
  paid: { name: 'Paid', color: 'bg-accent-soft text-accent-strong' },
  already_paid: { name: 'Already paid', color: 'bg-raised text-ink-2' },
  refused: { name: 'Refused', color: 'bg-danger-soft text-danger' },
  expired: { name: 'Expired', color: 'bg-raised text-ink-2' },
  failed: { name: 'Not paid', color: 'bg-danger-soft text-danger' },
};

export function StatusBadge({ status }: { status: keyof typeof STATUSES }) {
  const { name, color } = STATUSES[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${color}`}>{name}</span>;
}
