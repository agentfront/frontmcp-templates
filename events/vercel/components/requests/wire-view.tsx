import { useState } from 'react';

import { Badge } from '../badge';
import { Tabs } from '../tabs';
import type { Wire } from './requests';

type Side = 'request' | 'answer';

/** The secret of a letter is for the app and the server only, so the page never prints it. */
const hideSecret = (name: string, value: unknown) => (name === 'secret' ? 'whsec_… only the app and the server know it' : value);
const print = (value: unknown) => JSON.stringify(value, hideSecret, 2);

const printHeaders = (headers: Record<string, string>) => Object.entries(headers).map(([name, value]) => `${name}: ${value}`).join('\n');

function read(wire: Wire): { title: string; from: string; request: string; answer: string; status: number; isRefused: boolean } {
  if (wire.kind === 'letter') {
    const { headers, body, status } = wire;
    const answer = status === 401 ? '401 Unauthorized\n\nNobody sees this letter.' : `${status} OK\n\nThe server stops sending it.`;
    return { title: 'POST /api/app/letters', from: 'From your server to the app', request: `${printHeaders(headers)}\n\n${print(JSON.parse(body))}`, answer, status, isRefused: status !== 200 };
  }
  const { method, request, status, answer } = wire.exchange;
  const headers = { ...request.headers, Authorization: 'Bearer … the token of the sign-in' };
  return {
    title: method,
    from: 'From the app to your server',
    request: `POST /mcp\n${printHeaders(headers)}\n\n${print({ jsonrpc: '2.0', id: 1, method, params: request.params })}`,
    answer: `${status}\n\n${print(answer)}`,
    status,
    isRefused: status !== 200 || Boolean(answer.error),
  };
}

/** One request and its answer, as they went over the wire. */
export function WireView({ wire }: { wire: Wire }) {
  const [side, setSide] = useState<Side>('request');
  const { title, from, request, answer, status, isRefused } = read(wire);
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2.5">
        <h3 className="min-w-0 font-mono text-[15px] font-semibold break-words">{title}</h3>
        <p role="status" className="ml-auto text-sm text-muted">
          {from}
        </p>
        <Badge kind={isRefused ? 'bad' : 'good'}>{status}</Badge>
      </div>
      <p className="border-b border-line p-4 text-pretty sm:px-5">{wire.meaning}</p>
      <Tabs<Side>
        label="Show"
        selected={side}
        onSelect={setSide}
        listClassName="flex gap-5 px-4"
        tabClassName="min-h-11 border-b-2 border-transparent text-[15px] font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink"
        panelClassName="not-hidden:grid min-h-[17rem] sm:min-h-[21rem] grid-cols-1 content-start border-t border-line"
        tabs={[
          { id: 'request', name: 'Request', panel: <Sheet label="Request">{request}</Sheet> },
          { id: 'answer', name: 'Answer', panel: <Sheet label="Answer">{answer}</Sheet> },
        ]}
      />
    </div>
  );
}

const Sheet = ({ label, children }: { label: string; children: string }) => (
  <pre tabIndex={0} aria-label={label} className="max-h-[31rem] w-full overflow-auto p-5 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
    {children}
  </pre>
);
