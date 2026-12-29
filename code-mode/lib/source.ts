import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SourceFile {
  path: string;
  code: string;
}

/** A file of the server, for the page to show. */
export const sourceOfServer = (file: string): SourceFile => ({
  path: `mcp/${file}`,
  code: readFileSync(join(process.cwd(), 'mcp', file), 'utf8').trim(),
});

/** A tool the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string): SourceFile => ({
  path: `mcp/tools/${file}`,
  code: readFileSync(join(process.cwd(), 'guide', file), 'utf8').trim(),
});
