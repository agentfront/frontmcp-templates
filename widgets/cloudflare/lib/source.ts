import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = [
  'mcp/tools/find-shows.ts',
  'mcp/tools/show-seats.ts',
  'mcp/tools/hold-seats.ts',
  'mcp/widgets/seat-map.widget.tsx',
  'mcp/widgets/seat-map.styles.ts',
  'theater/box-office.ts',
] as const;

export const sourceOf = (path: (typeof SHOWN)[number]): SourceFile => ({ path, code: readProjectFile(path) });

export const sourcesOfTools = (): Record<string, SourceFile[]> => ({
  find_shows: [sourceOf('mcp/tools/find-shows.ts')],
  show_seats: [sourceOf('mcp/tools/show-seats.ts'), sourceOf('mcp/widgets/seat-map.widget.tsx')],
  hold_seats: [sourceOf('mcp/tools/hold-seats.ts')],
});

/** A file the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, path: string): SourceFile => ({ path, code: readProjectFile(`guide/${file}`) });
