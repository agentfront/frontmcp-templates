import type { ModelContext } from '@/lib/widget-host';

const LABELS: Record<string, string> = { show: 'show', picked: 'picked', price: 'price', held: 'held', code: 'code', until: 'until' };

const readable = (name: string, value: unknown) => {
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : 'nothing yet';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return name === 'until' ? new Date(String(value)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : String(value);
};

/** What the widget told the model. It changes with every seat, and no message shows up in the chat. */
export function ModelContextList({ context }: { context?: ModelContext }) {
  const facts = Object.entries(context?.data ?? {}).filter(([name]) => name in LABELS);
  if (facts.length === 0) return <p className="text-[15px] text-muted">Nothing yet. The page in the chat tells it.</p>;
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 font-mono text-[13px] leading-relaxed">
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{LABELS[name]}</dt>
          <dd className="font-semibold break-words">{readable(name, value)}</dd>
        </div>
      ))}
    </dl>
  );
}
