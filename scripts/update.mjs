/**
 * Brings every starter to one version of FrontMCP, and its other packages to the newest that its package.json allows.
 * node scripts/update.mjs <version, or a tag of npm such as latest>
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { PROJECTS, ROOT } from './projects.mjs';

const wanted = process.argv[2];
if (!wanted) throw new Error('Usage: node scripts/update.mjs <version, or a tag of npm such as latest>');
const version = JSON.parse(execFileSync('npm', ['view', `@frontmcp/sdk@${wanted}`, 'version', '--json'], { encoding: 'utf8' }));
if (typeof version !== 'string') throw new Error(`${wanted} is not one version of FrontMCP.`);

const isOriginal = ({ host }) => host === 'vercel';
const folderOf = ({ starter, host }) => join(ROOT, starter, host);
const refreshLock = (folder) => execFileSync('npm', ['update', '--package-lock-only', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' });

for (const folder of PROJECTS.filter(isOriginal).map(folderOf)) {
  const path = join(folder, 'package.json');
  writeFileSync(path, readFileSync(path, 'utf8').replace(/("@frontmcp\/[^"]+": )"[^"]+"/g, `$1"${version}"`));
  refreshLock(folder);
}
execFileSync(process.execPath, [join(import.meta.dirname, 'platforms.mjs')], { stdio: 'inherit' });
PROJECTS.filter((project) => !isOriginal(project)).map(folderOf).forEach(refreshLock);
console.log(`Every starter names FrontMCP ${version}. Test them with node scripts/check-all.mjs.`);
