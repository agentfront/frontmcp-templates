import { readGuideFile, readServerFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The tools whose code the page shows. A tool of yours is not here, so its code stays private unless you add it. */
const SHOWN_TOOLS: Record<string, string> = {
  track_order: 'track-order.ts',
  find_orders: 'find-orders.ts',
};

/** The code of one of the server's tools, if the page may show it. */
export function sourceOfTool(name: string): SourceFile | undefined {
  const file = SHOWN_TOOLS[name];
  return file ? { path: `mcp/tools/${file}`, code: readServerFile(`tools/${file}`) } : undefined;
}

/** A tool the page teaches, with the path to save it at. */
export function sourceOfGuide(file: string): SourceFile {
  return { path: `mcp/tools/${file}`, code: readGuideFile(file) };
}
