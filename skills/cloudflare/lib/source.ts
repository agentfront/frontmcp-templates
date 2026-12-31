import { readProjectFile } from './project-files';

export interface SourceFile {
  path: string;
  code: string;
}

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = [
  'mcp/recipes.ts',
  'mcp/bread-page.ts',
  'mcp/tools/open-recipe.ts',
  'mcp/tools/mix-dough.ts',
  'mcp/tools/fold-dough.ts',
  'mcp/tools/rest-dough.ts',
  'mcp/tools/bake.ts',
  'skills/bake-croissants/SKILL.md',
  'skills/bake-croissants/references/oven.md',
] as const;

export const sourceOf = (path: (typeof SHOWN)[number]): SourceFile => ({ path, code: readProjectFile(path) });

export const sourcesOfTools = (): Record<string, SourceFile[]> => ({
  open_recipe: [sourceOf('mcp/tools/open-recipe.ts'), sourceOf('mcp/recipes.ts')],
  mix_dough: [sourceOf('mcp/tools/mix-dough.ts')],
  fold_dough: [sourceOf('mcp/tools/fold-dough.ts')],
  rest_dough: [sourceOf('mcp/tools/rest-dough.ts')],
  bake: [sourceOf('mcp/tools/bake.ts'), sourceOf('mcp/bread-page.ts')],
});

/** A file the page teaches. Save it at the same path, without `guide/`. */
export const sourceOfGuide = (path: string): SourceFile => ({ path, code: readProjectFile(`guide/${path}`) });
