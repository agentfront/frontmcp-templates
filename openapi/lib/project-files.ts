import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** A file in `mcp/`, for the page to show. */
export const readServerFile = (file: string) => readFileSync(join(process.cwd(), 'mcp', file), 'utf8').trim();

/** A file in `guide/`, for the page to show. */
export const readGuideFile = (file: string) => readFileSync(join(process.cwd(), 'guide', file), 'utf8').trim();
