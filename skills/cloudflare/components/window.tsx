import type { ReactNode } from 'react';

/** A window of an AI app. */
export function Window({ title, isBusy = false, children }: { title: string; isBusy?: boolean; children: ReactNode }) {
  return (
    <section aria-label={title} aria-busy={isBusy} className="card min-w-0 overflow-hidden">
      <div className="relative flex min-h-10 items-center justify-center border-b border-line bg-raised pr-3 pl-16 text-center font-mono sm:px-16 text-[13px] text-muted" aria-hidden="true">
        <span className="absolute left-4 flex gap-1.5">
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
        </span>
        {title}
      </div>
      <div className="p-1.5 sm:p-5">{children}</div>
    </section>
  );
}
