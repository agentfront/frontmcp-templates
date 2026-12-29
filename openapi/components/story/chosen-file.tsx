import type { ApiOperation } from '@/lib/api-operations';
import { writeOperationsFile } from '@/lib/operations-file';

import { CodeFile } from '../code-file';
import { MethodBadge } from '../method-badge';

/** What the ticks mean: the tools as the model reads them, and the file that makes it so. */
export function ChosenFile({ operations, chosen }: { operations: ApiOperation[]; chosen: ApiOperation[] }) {
  const hidden = operations.length - chosen.length;

  return (
    <section id="chosen" aria-labelledby="chosen-title" className="page py-16 sm:py-24">
      <h2 id="chosen-title" className="title">
        Your ticks,
        <span className="block">as a file</span>
      </h2>
      <p className="lead">One short list decides it. An operation that is not on it does not exist for the model, whatever it is asked.</p>
      <div className="mt-12 grid items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="glow-panel min-w-0 p-3 sm:p-8">
          <div className="card overflow-hidden">
            <CodeFile path="mcp/operations.ts" code={writeOperationsFile(chosen)} />
          </div>
          <p className="card mt-4 p-4 sm:p-5">Save it in your copy and deploy. This demo keeps its own list, so nobody can change what it serves.</p>
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-bold tracking-tight">What the model sees</h3>
          <ul className="mt-3 grid gap-2.5">
            {chosen.map(({ id, method, toolName, description, needsKey }) => (
              <li key={id} className="card p-4 shadow-none">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono font-semibold break-all">{toolName}</span>
                  <MethodBadge method={method} />
                </p>
                <p className="mt-1 text-[15px] leading-snug text-ink-2">{description}</p>
                {needsKey && <p className="mt-1.5 text-[15px] leading-snug text-muted">The API wants a key for this one. Step 4 below adds it.</p>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-muted">
            {chosen.length === 0 && 'Nothing. '}
            {hidden > 0 && `${hidden} more in the API, and the model does not know about ${hidden === 1 ? 'it' : 'them'}.`}
          </p>
        </div>
      </div>
    </section>
  );
}
