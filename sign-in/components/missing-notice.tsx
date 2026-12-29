import type { Missing } from '@/house/setup';

/** What is wrong in short, with the way to the steps. */
export const MissingHint = ({ missing }: { missing: Missing }) => (
  <div role="alert" className="card border-ask p-4 sm:p-5 wide:p-4">
    <p className="text-lg leading-snug font-bold tracking-tight">The door stays shut</p>
    <p className="mt-0.5 text-[15px] leading-snug text-ink-2">{missing.title}. Nobody can sign in until then.</p>
    <a className="button-primary mt-3 w-full" href="#answers">
      See what to do
    </a>
  </div>
);

/** What to do about a server that lets nobody in yet. */
export function MissingNotice({ missing: { what, title, steps } }: { missing: Missing }) {
  return (
    <div role="alert" className="card mx-auto mt-12 grid max-w-2xl gap-2 p-6 sm:p-8">
      <p className="text-xl font-bold tracking-tight text-danger">{title}</p>
      <p>So this server lets nobody in, and gives nobody an answer.</p>
      <ol className="mt-1 grid list-decimal gap-1.5 pl-5 marker:text-muted">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {what !== 'provider' && (
        <p className="mt-1 text-[15px] text-muted">
          Running it as one process, such as <code className="font-mono text-sm">npm start</code> on your computer? Then <code className="font-mono text-sm">MEMORY_STORE=on</code> is enough.
        </p>
      )}
    </div>
  );
}
