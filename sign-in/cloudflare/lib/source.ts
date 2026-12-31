import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = [
  'mcp/sign-in.ts',
  'mcp/house-tool.ts',
  'mcp/server.ts',
  'mcp/tools/get-my-mail.ts',
  'mcp/tools/get-laundry-day.ts',
  'mcp/tools/find-full-mailboxes.ts',
  'house/who-asks.ts',
  'house/residents.ts',
] as const;

export const sourceOf = (path: (typeof SHOWN)[number]): SourceFile => ({ path, code: readProjectFile(path) });

export const sourcesOfTools = (): Record<string, SourceFile> => ({
  get_my_mail: sourceOf('mcp/tools/get-my-mail.ts'),
  get_laundry_day: sourceOf('mcp/tools/get-laundry-day.ts'),
  find_full_mailboxes: sourceOf('mcp/tools/find-full-mailboxes.ts'),
});

/** A tool the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, path: string): SourceFile => ({ path, code: readProjectFile(`guide/${file}`) });
