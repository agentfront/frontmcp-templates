import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FOLDERS = ['mcp', 'observatory', 'workflows'];

/** While you develop: when a file of the server was saved last. A build never changes, so there it is 0. */
export function editedAt(): number {
  if (process.env.NODE_ENV !== 'development') return 0;
  const files = FOLDERS.flatMap((folder) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((file) => join(folder, file)));
  return Math.max(...files.map((file) => statSync(file).mtimeMs));
}
