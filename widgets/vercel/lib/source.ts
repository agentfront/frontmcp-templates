import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SourceFile {
  path: string;
  code: string;
}

const read = (path: string) => readFileSync(path, 'utf8').trim();

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = {
  'mcp/tools/find-shows.ts': () => read(join(process.cwd(), 'mcp/tools/find-shows.ts')),
  'mcp/tools/show-seats.ts': () => read(join(process.cwd(), 'mcp/tools/show-seats.ts')),
  'mcp/tools/hold-seats.ts': () => read(join(process.cwd(), 'mcp/tools/hold-seats.ts')),
  'mcp/widgets/seat-map.widget.tsx': () => read(join(process.cwd(), 'mcp/widgets/seat-map.widget.tsx')),
  'mcp/widgets/seat-map.styles.ts': () => read(join(process.cwd(), 'mcp/widgets/seat-map.styles.ts')),
  'theater/box-office.ts': () => read(join(process.cwd(), 'theater/box-office.ts')),
};

export const sourceOf = (path: keyof typeof SHOWN): SourceFile => ({ path, code: SHOWN[path]() });

export const sourcesOfTools = (): Record<string, SourceFile[]> => ({
  find_shows: [sourceOf('mcp/tools/find-shows.ts')],
  show_seats: [sourceOf('mcp/tools/show-seats.ts'), sourceOf('mcp/widgets/seat-map.widget.tsx')],
  hold_seats: [sourceOf('mcp/tools/hold-seats.ts')],
});

/** A file the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, path: string): SourceFile => ({ path, code: read(join(process.cwd(), 'guide', file)) });
