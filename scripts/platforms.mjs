/**
 * Writes the versions for the other platforms from <template>/vercel. What is different there is in scripts/<platform>/.
 * With --check it writes nothing, and fails when a folder is out of date.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import * as cli from './cli/changes.mjs';
import * as cloudflare from './cloudflare/changes.mjs';
import * as node from './node/changes.mjs';
import { ROOT } from './projects.mjs';

const PLATFORMS = { cloudflare, node, cli };
const LOCK = 'package-lock.json';
const CLOUDFLARE_CATEGORIES = ['starter', 'storage', 'ai'];

const isCheck = process.argv.includes('--check');
const problems = [];

for (const [name, platform] of Object.entries(PLATFORMS)) {
  for (const template of platform.TEMPLATES) {
    const folder = `${template}/${name}`;
    const wanted = buildFiles(template, platform);
    reportLeftovers(folder, wanted, platform.LEFTOVERS);
    if (isCheck) compare(folder, wanted);
    else if (problems.length === 0) write(folder, wanted);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(isCheck ? 'Every version is up to date with its original.' : 'Wrote the versions for the other platforms.');

/** The files of a folder that git knows or would add, as paths inside that folder. */
function listFiles(folder) {
  if (!existsSync(join(ROOT, folder))) return [];
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: join(ROOT, folder), encoding: 'utf8' });
  return [...new Set(listed.split('\n'))].filter((file) => file && file !== LOCK && existsSync(join(ROOT, folder, file)));
}

/** Every file of one version, by path: what it takes from the original, then its own files on top, then the edits. */
function buildFiles(template, platform) {
  const original = `${template}/vercel`;
  const files = new Map(takeFiles(original, platform.choiceOf(template)));
  for (const folder of platform.foldersOf(template)) {
    for (const file of listFiles(folder)) files.set(file, readFileSync(join(ROOT, folder, file)));
  }
  for (const [file, edits] of platform.editsOf(template)) {
    const text = fillSections(files.get(file)?.toString() ?? '');
    files.set(file, Buffer.from(applyEdits(`${original}/${file}`, text, edits)));
  }
  const manifest = platform.packageOf(template, JSON.parse(readFileSync(join(ROOT, original, 'package.json'), 'utf8')));
  reportCategories(template, manifest.cloudflare?.categories ?? []);
  return files.set('package.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
}

/** The Deploy to Cloudflare button refuses a project with any other category, and only says that it can not read it. */
function reportCategories(template, categories) {
  const unknown = categories.filter((category) => !CLOUDFLARE_CATEGORIES.includes(category));
  if (unknown.length > 0) problems.push(`${template}/cloudflare has a category that Cloudflare does not know: ${unknown.join(', ')}. It knows ${CLOUDFLARE_CATEGORIES.join(', ')}.`);
}

/** The files of the original that a version takes, under their new path. A name with a slash at the end is a folder. */
function takeFiles(original, { only, without = [], moved = {} }) {
  const files = listFiles(original);
  const isNamed = (names, file) => names.some((name) => file === name || (name.endsWith('/') && file.startsWith(name)));
  for (const name of [...(only ?? without), ...Object.keys(moved)]) {
    if (!files.some((file) => isNamed([name], file))) problems.push(`${original}/${name} is gone. Take it out of the changes.`);
  }
  const taken = files.filter((file) => (only ? isNamed(only, file) : !isNamed(without, file)));
  return taken.map((file) => [newPath(file, moved), readFileSync(join(ROOT, original, file))]);
}

function newPath(file, moved) {
  const folder = Object.keys(moved).find((name) => file.startsWith(name));
  return folder ? file.replace(folder, moved[folder]) : file;
}

/** `<!-- Run it, from a/README.md -->` stands for that section of the other file, so both always say the same. */
function fillSections(text) {
  return text.replaceAll(/^<!-- (.+), from (.+\.md) -->$/gm, (_line, heading, path) => readSection(path, heading));
}

function readSection(path, heading) {
  const sections = readFileSync(join(ROOT, path), 'utf8').split(/^(?=## )/m);
  const section = sections.find((candidate) => candidate.startsWith(`## ${heading}\n`));
  if (!section) problems.push(`${path} has no section "${heading}".`);
  return section?.trim() ?? '';
}

/** An edit is a pair: what the text says, exactly once, and what to say instead. With a third value, 'every', it may say it more often. */
function applyEdits(path, original, edits) {
  let text = original;
  for (const [find, replacement, often] of edits) {
    const parts = find instanceof RegExp ? text.match(new RegExp(find, 'g')) : text.split(find).slice(1);
    const count = parts?.length ?? 0;
    if (often === 'every' && count > 0) text = text.replaceAll(find instanceof RegExp ? new RegExp(find, 'g') : find, replacement);
    else if (count === 1) text = text.replace(find, find instanceof RegExp ? replacement : () => replacement);
    else problems.push(`${path} has this ${count} times instead of once: ${String(find)}`);
  }
  return text;
}

function reportLeftovers(folder, files, leftovers) {
  for (const [file, content] of files) {
    const leftover = file.endsWith('.png') ? undefined : content.toString().match(leftovers);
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
  problems.push(`${folder} is out of date. Run node scripts/platforms.mjs. It differs in ${differing.slice(0, 5).join(', ')}${rest}.`);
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
    // The packages of FrontMCP pin each other, so `install` cannot move them to another version one by one
    const command = existsSync(join(ROOT, folder, LOCK)) ? 'update' : 'install';
    execFileSync('npm', [command, '--package-lock-only', '--no-audit', '--no-fund'], { cwd: join(ROOT, folder), stdio: 'inherit' });
  }
}

function isLockCurrent(folder, wanted) {
  const path = join(ROOT, folder, LOCK);
  if (!existsSync(path)) return false;
  const locked = JSON.parse(readFileSync(path, 'utf8')).packages[''];
  const { dependencies, devDependencies } = JSON.parse(wanted.get('package.json').toString());
  return isDeepStrictEqual({ ...locked.dependencies }, dependencies) && isDeepStrictEqual({ ...locked.devDependencies }, devDependencies);
}
