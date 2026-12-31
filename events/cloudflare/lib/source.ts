import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The tools whose code the page shows. A tool of yours is not here, so its code stays private unless you add it. */
const SHOWN_TOOLS: Record<string, string> = {
  list_ships: 'list-ships.ts',
  get_ship: 'get-ship.ts',
};

export const sourcesOfTools = (): Record<string, SourceFile> =>
  Object.fromEntries(Object.entries(SHOWN_TOOLS).map(([name, file]) => [name, { path: `mcp/tools/${file}`, code: readProjectFile(`mcp/tools/${file}`) }]));

export const sourceOfEvent = (): SourceFile => ({ path: 'mcp/events/ship-arrived.ts', code: readProjectFile('mcp/events/ship-arrived.ts') });

export const sourceOfPublish = (): SourceFile => ({ path: 'harbor/publish.ts', code: readProjectFile('harbor/publish.ts') });

/** A file the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, path: string): SourceFile => ({ path, code: readProjectFile(`guide/${file}`) });
