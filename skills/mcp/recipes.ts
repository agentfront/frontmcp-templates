import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { skillDir } from '@frontmcp/sdk';

const FOLDER = join(process.cwd(), 'skills');
const names = readdirSync(FOLDER, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);

/** Every folder in `skills/` is one skill. Add a folder, and the server has it. */
export const recipes = await Promise.all(names.map((name) => skillDir(join(FOLDER, name))));

/** All pages, read once. A page that is not in this list does not exist, so no path can lead out of the folder. */
export const pages = new Map(
  names.flatMap((name) =>
    readdirSync(join(FOLDER, name), { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.md'))
      .map((file) => [`${name}/${file}`, readFileSync(join(FOLDER, name, file), 'utf8')] as const),
  ),
);
