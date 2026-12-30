import type { ReactNode } from 'react';

const COLORS = {
  good: 'bg-accent-soft text-accent-strong',
  bad: 'bg-danger-soft text-danger',
  waiting: 'bg-ask-soft text-ask',
  quiet: 'bg-raised text-ink-2',
};

export function Badge({ kind, children }: { kind: keyof typeof COLORS; children: ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${COLORS[kind]}`}>{children}</span>;
}
