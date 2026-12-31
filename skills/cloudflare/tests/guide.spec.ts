import { readdirSync, readFileSync } from 'node:fs';

import { readSkillFilesWith, skillDir } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { sourceOfGuide, sourcesOfTools } from '@/lib/source';
import { recipes } from '@/mcp/recipes';

it('the recipe the page teaches is a skill, and says the numbers that work', async () => {
  // The guide is not in the Worker, so this reads it from the disk
  readSkillFilesWith();
  const skill = await skillDir('guide/skills/bake-white-bread');
  expect(skill.metadata).toMatchObject({ name: 'bake-white-bread', description: expect.stringContaining('white bread') });
  const { path, code } = sourceOfGuide('skills/bake-white-bread/SKILL.md');
  expect(path).toBe('skills/bake-white-bread/SKILL.md');
  for (const number of ['540 g', '2 hours', '195, for 48 minutes']) expect(code).toContain(number);
});

it('every folder in skills/ is a recipe with the same name', () => {
  const folders = readdirSync('skills', { withFileTypes: true }).filter((entry) => entry.isDirectory());
  expect(recipes.map(({ metadata }) => metadata.name).sort()).toEqual(folders.map(({ name }) => name).sort());
});

it('shows the code of the tools on the list', () => {
  const sources = sourcesOfTools();
  expect(Object.keys(sources)).toEqual(['open_recipe', 'mix_dough', 'fold_dough', 'rest_dough', 'bake']);
  for (const [name, [source]] of Object.entries(sources)) expect(source!.code).toContain(`name: '${name}'`);
});

it('the step to change is the one that the page names', () => {
  expect(readFileSync('skills/bake-croissants/SKILL.md', 'utf8')).toContain('5. Bake it with the dial at **170, for 18 minutes**');
});
