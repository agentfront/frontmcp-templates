import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The tools whose code the page shows. A tool of yours is not here, so its code stays private unless you add it. */
const SHOWN_TOOLS: Record<string, string> = {
  find_tickets: 'find-tickets.ts',
  refund_ticket: 'refund-ticket.ts',
  get_refund: 'get-refund.ts',
};

/** The code of one of the server's tools, if the page may show it. */
export function sourceOfTool(name: string): SourceFile | undefined {
  const file = SHOWN_TOOLS[name];
  return file ? { path: `mcp/tools/${file}`, code: readProjectFile(`mcp/tools/${file}`) } : undefined;
}

/** A file the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string, folder: string): SourceFile => ({
  path: `${folder}/${file}`,
  code: readProjectFile(`guide/${file}`),
});

/** The rules of the desk: the limit, and how long everything lasts. */
export function sourceOfRules(): SourceFile {
  const code = readProjectFile('desk/rules.ts');
  return { path: 'desk/rules.ts', code: code.slice(code.indexOf('const MINUTE'), code.indexOf('export type Status')).trim() };
}
