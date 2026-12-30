import { Tool, z } from '@frontmcp/sdk';

import { BakeryTool } from '../bakery-tool';
import { pages, recipes } from '../recipes';

const list = recipes.map(({ metadata: { name, description } }) => `- ${name}: ${description}`).join('\n');

/** The same recipes as `skill://`, for an app that only knows tools. */
@Tool({
  name: 'open_recipe',
  title: 'Open a recipe',
  description: `Read how this bakery makes something. Do it before you mix anything.\n${list}`,
  inputSchema: {
    recipe: z.enum(recipes.map(({ metadata }) => metadata.name) as [string, ...string[]]),
    page: z.string().max(200).default('SKILL.md').describe('Another page that the recipe links to, such as references/oven.md'),
  },
  outputSchema: { text: z.string() },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class OpenRecipeTool extends BakeryTool {
  async execute({ recipe, page }: { recipe: string; page: string }) {
    const text = pages.get(`${recipe}/${page}`);
    return { text: text ?? this.fail(`This recipe has no such page. It has: ${this.pagesOf(recipe).join(', ')}`) };
  }

  private pagesOf(recipe: string): string[] {
    return [...pages.keys()].filter((path) => path.startsWith(`${recipe}/`)).map((path) => path.slice(recipe.length + 1));
  }
}
