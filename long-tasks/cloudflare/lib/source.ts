import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = [
  'mcp/tools/take-picture.ts',
  'mcp/tools/get-picture.ts',
  'mcp/tools/watch-picture.ts',
  'mcp/tools/answer-question.ts',
  'mcp/tools/cancel-picture.ts',
  'mcp/widgets/picture.widget.tsx',
  'workflows/take-picture.ts',
  'observatory/pictures.ts',
] as const;

export const sourceOf = (path: (typeof SHOWN)[number]): SourceFile => ({ path, code: readProjectFile(path) });

export const sourcesOfTools = (): Record<string, SourceFile[]> => ({
  take_picture: [sourceOf('mcp/tools/take-picture.ts'), sourceOf('workflows/take-picture.ts')],
  get_picture: [sourceOf('mcp/tools/get-picture.ts'), sourceOf('mcp/widgets/picture.widget.tsx')],
  answer_question: [sourceOf('mcp/tools/answer-question.ts')],
  cancel_picture: [sourceOf('mcp/tools/cancel-picture.ts')],
});

/** A file the page teaches. Save it at the same path, without `guide/`. */
export const sourceOfGuide = (path: string): SourceFile => ({ path, code: readProjectFile(`guide/${path}`) });
