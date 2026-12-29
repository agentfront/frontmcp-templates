import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SourceFile {
  path: string;
  code: string;
}

const read = (path: string) => readFileSync(path, 'utf8').trim();

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = {
  'mcp/sign-in.ts': () => read(join(process.cwd(), 'mcp/sign-in.ts')),
  'mcp/house-tool.ts': () => read(join(process.cwd(), 'mcp/house-tool.ts')),
  'mcp/server.ts': () => read(join(process.cwd(), 'mcp/server.ts')),
  'mcp/tools/get-my-mail.ts': () => read(join(process.cwd(), 'mcp/tools/get-my-mail.ts')),
  'mcp/tools/get-laundry-day.ts': () => read(join(process.cwd(), 'mcp/tools/get-laundry-day.ts')),
  'mcp/tools/find-full-mailboxes.ts': () => read(join(process.cwd(), 'mcp/tools/find-full-mailboxes.ts')),
  'house/who-asks.ts': () => read(join(process.cwd(), 'house/who-asks.ts')),
  'house/residents.ts': () => read(join(process.cwd(), 'house/residents.ts')),
};

export const sourceOf = (path: keyof typeof SHOWN): SourceFile => ({ path, code: SHOWN[path]() });

export const sourcesOfTools = (): Record<string, SourceFile> => ({
  get_my_mail: sourceOf('mcp/tools/get-my-mail.ts'),
  get_laundry_day: sourceOf('mcp/tools/get-laundry-day.ts'),
  find_full_mailboxes: sourceOf('mcp/tools/find-full-mailboxes.ts'),
});

/** A tool the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, path: string): SourceFile => ({ path, code: read(join(process.cwd(), 'guide', file)) });
