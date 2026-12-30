import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SourceFile {
  path: string;
  code: string;
}

const read = (path: string) => readFileSync(path, 'utf8').trim();

/** The files the page shows, as they run. A file of yours is not here, so its code stays private unless you add it. */
const SHOWN = {
  'mcp/recipes.ts': () => read(join(process.cwd(), 'mcp/recipes.ts')),
  'mcp/bread-page.ts': () => read(join(process.cwd(), 'mcp/bread-page.ts')),
  'mcp/tools/open-recipe.ts': () => read(join(process.cwd(), 'mcp/tools/open-recipe.ts')),
  'mcp/tools/mix-dough.ts': () => read(join(process.cwd(), 'mcp/tools/mix-dough.ts')),
  'mcp/tools/fold-dough.ts': () => read(join(process.cwd(), 'mcp/tools/fold-dough.ts')),
  'mcp/tools/rest-dough.ts': () => read(join(process.cwd(), 'mcp/tools/rest-dough.ts')),
  'mcp/tools/bake.ts': () => read(join(process.cwd(), 'mcp/tools/bake.ts')),
  'skills/bake-croissants/SKILL.md': () => read(join(process.cwd(), 'skills/bake-croissants/SKILL.md')),
  'skills/bake-croissants/references/oven.md': () => read(join(process.cwd(), 'skills/bake-croissants/references/oven.md')),
};

export const sourceOf = (path: keyof typeof SHOWN): SourceFile => ({ path, code: SHOWN[path]() });

export const sourcesOfTools = (): Record<string, SourceFile[]> => ({
  open_recipe: [sourceOf('mcp/tools/open-recipe.ts'), sourceOf('mcp/recipes.ts')],
  mix_dough: [sourceOf('mcp/tools/mix-dough.ts')],
  fold_dough: [sourceOf('mcp/tools/fold-dough.ts')],
  rest_dough: [sourceOf('mcp/tools/rest-dough.ts')],
  bake: [sourceOf('mcp/tools/bake.ts'), sourceOf('mcp/bread-page.ts')],
});

/** A file the page teaches. Save it at the same path, without `guide/`. */
export const sourceOfGuide = (path: string): SourceFile => ({ path, code: read(join(process.cwd(), 'guide', path)) });
