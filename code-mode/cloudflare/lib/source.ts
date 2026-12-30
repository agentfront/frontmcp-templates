import { readGuideFile, readServerFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** A file of the server, for the page to show. */
export const sourceOfServer = (file: string): SourceFile => ({
  path: `mcp/${file}`,
  code: readServerFile(file),
});

/** A tool the page teaches, with the path to save it at. */
export const sourceOfGuide = (file: string): SourceFile => ({
  path: `mcp/tools/${file}`,
  code: readGuideFile(file),
});
