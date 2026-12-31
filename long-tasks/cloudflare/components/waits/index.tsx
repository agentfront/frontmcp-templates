import type { ReactNode } from 'react';

/** The end of the scale, in seconds. */
const LONGEST = 900;

interface Wait {
  who: string;
  says: ReactNode;
  seconds: number;
  source?: string;
  isOurs?: boolean;
}

/** Only numbers that somebody documents. */
const WAITS: Wait[] = [
  { who: 'A Worker, when the caller is gone', says: '30 seconds', seconds: 30, source: 'https://developers.cloudflare.com/workers/platform/limits/' },
  { who: 'Claude Code', says: '2 minutes, then the call moves to the background', seconds: 120, source: 'https://code.claude.com/docs/en/mcp' },
  { who: 'Claude', says: '4 minutes for one tool call', seconds: 240, source: 'https://claude.com/docs/connectors/building' },
  { who: 'This picture', says: 'up to 12 minutes, if you answer late', seconds: 720, isOurs: true },
  { who: 'A pause in Cloudflare Workflows', says: 'up to 5 years', seconds: LONGEST, source: 'https://developers.cloudflare.com/workflows/reference/limits/', isOurs: true },
];

/** How long everybody waits, and why the work is not inside the tool. */
export function Waits() {
  return (
    <section id="waits" aria-labelledby="waits-title" className="page py-16 sm:py-24">
      <h2 id="waits-title" className="title">
        Everybody stops waiting.
        <span className="block">The work goes on.</span>
      </h2>
      <p className="lead">A tool that works while the chat waits is cut off sooner or later. Here the tool only starts the work, and that takes less than a second.</p>
      <ul className="card mx-auto mt-12 max-w-3xl divide-y divide-line px-4 sm:px-7">
        {WAITS.map(({ who, says, seconds, source, isOurs }) => (
          <li key={who} className="py-4">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4">
              <b>{who}</b>
              <span className="text-[15px] text-ink-2">
                {says}
                {source && (
                  <a className="link ml-2 inline-block py-1.5" href={source}>
                    source<span className="sr-only"> for {who}</span>
                  </a>
                )}
              </span>
            </p>
            <div className="mt-1.5 h-2.5 rounded-full bg-raised" aria-hidden="true">
              <div
                className={`h-full rounded-full ${isOurs ? 'bg-accent' : 'bg-line-strong'} ${seconds === LONGEST ? 'mask-r-from-60%' : ''}`}
                style={{ width: `${(seconds / LONGEST) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mx-auto mt-5 max-w-3xl text-center text-[15px] text-muted">Read on December 30 and 31, 2026. ChatGPT does not say how long it waits.</p>
    </section>
  );
}
