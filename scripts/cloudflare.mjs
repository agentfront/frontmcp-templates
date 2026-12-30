/** Writes <template>/cloudflare from <template>/vercel. With --check it writes nothing, and fails when a folder is out of date. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { editsOf, LEFT_OUT, packageOf, TEMPLATES } from './cloudflare/changes.mjs';

const ROOT = join(import.meta.dirname, '..');
const FILES = 'scripts/cloudflare/files';
const LOCK = 'package-lock.json';
const LEFTOVERS = /vercel|botid|upstash|ai gateway|shared ?chat/i;

const isCheck = process.argv.includes('--check');
const problems = [];

for (const template of TEMPLATES) {
  const folder = `${template}/cloudflare`;
  const wanted = buildFiles(template);
  reportLeftovers(folder, wanted);
  if (isCheck) compare(folder, wanted);
  else if (problems.length === 0) write(folder, wanted);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(isCheck ? 'The Cloudflare versions are up to date.' : 'Wrote the Cloudflare versions.');

/** The files of a folder that git knows or would add, as paths inside that folder. */
function listFiles(folder) {
  if (!existsSync(join(ROOT, folder))) return [];
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: join(ROOT, folder), encoding: 'utf8' });
  return [...new Set(listed.split('\n'))].filter((file) => file && file !== LOCK && existsSync(join(ROOT, folder, file)));
}

/** Every file of the Cloudflare version, by path: the template's own, then ours on top, then the edits. */
function buildFiles(template) {
  const files = new Map();
  for (const folder of [`${template}/vercel`, `${FILES}/all`, `${FILES}/${template}`]) {
    for (const file of listFiles(folder)) files.set(file, readFileSync(join(ROOT, folder, file)));
  }
  for (const file of LEFT_OUT) {
    if (!files.delete(file)) problems.push(`${template}/vercel/${file} is gone. Take it out of LEFT_OUT.`);
  }
  for (const [file, edits] of editsOf(template)) {
    files.set(file, Buffer.from(applyEdits(`${template}/vercel/${file}`, files.get(file)?.toString() ?? '', edits)));
  }
  const packageJson = packageOf(template, JSON.parse(files.get('package.json').toString()));
  return files.set('package.json', Buffer.from(`${JSON.stringify(packageJson, null, 2)}\n`));
}

function applyEdits(path, original, edits) {
  let text = original;
  for (const [find, replacement] of edits) {
    const parts = find instanceof RegExp ? text.match(new RegExp(find, 'g')) : text.split(find).slice(1);
    const count = parts?.length ?? 0;
    if (count === 1) text = text.replace(find, find instanceof RegExp ? replacement : () => replacement);
    else problems.push(`${path} has this ${count} times instead of once: ${String(find)}`);
  }
  return text;
}

function reportLeftovers(folder, files) {
  for (const [file, content] of files) {
    const leftover = file.endsWith('.png') ? undefined : content.toString().match(LEFTOVERS);
    if (leftover) problems.push(`${folder}/${file} still says "${leftover[0]}".`);
  }
}

function compare(folder, wanted) {
  const isCurrent = ([file, content]) => existsSync(join(ROOT, folder, file)) && readFileSync(join(ROOT, folder, file)).equals(content);
  const outdated = [...wanted].filter((entry) => !isCurrent(entry)).map(([file]) => file);
  const surplus = listFiles(folder).filter((file) => !wanted.has(file));
  const locks = isLockCurrent(folder, wanted) ? [] : [LOCK];
  const differing = [...outdated, ...surplus, ...locks];
  if (differing.length === 0) return;
  const rest = differing.length > 5 ? ` and ${differing.length - 5} more` : '';
  problems.push(`${folder} is out of date. Run node scripts/cloudflare.mjs. It differs in ${differing.slice(0, 5).join(', ')}${rest}.`);
}

function write(folder, wanted) {
  for (const file of listFiles(folder)) {
    if (!wanted.has(file)) rmSync(join(ROOT, folder, file));
  }
  for (const [file, content] of wanted) {
    const path = join(ROOT, folder, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  if (!isLockCurrent(folder, wanted)) {
    execFileSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], { cwd: join(ROOT, folder), stdio: 'inherit' });
  }
}

function isLockCurrent(folder, wanted) {
  const path = join(ROOT, folder, LOCK);
  if (!existsSync(path)) return false;
  const locked = JSON.parse(readFileSync(path, 'utf8')).packages[''];
  const { dependencies, devDependencies } = JSON.parse(wanted.get('package.json').toString());
  return isDeepStrictEqual({ ...locked.dependencies }, dependencies) && isDeepStrictEqual({ ...locked.devDependencies }, devDependencies);
}
