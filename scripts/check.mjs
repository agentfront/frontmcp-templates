/**
 * Tests one template from a clean copy, as someone who just downloaded it.
 * node scripts/check.mjs <template> <vercel|cloudflare> [--frontmcp <version, or a folder with .tgz files>] [--chrome]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = join(import.meta.dirname, '..');
const HOSTS = ['vercel', 'cloudflare'];
const { FORCE_COLOR: _color, ...inherited } = process.env;
const port = process.env.PORT ?? String(await findFreePort());

const { template, host, frontmcp, chrome } = readCommand();
const environment = {
  ...inherited,
  CI: '1',
  PORT: port,
  TEST_PORT: port,
  WRANGLER_SEND_METRICS: 'false',
  NEXT_TELEMETRY_DISABLED: '1',
};
const source = host === 'cloudflare' ? join(ROOT, 'cloudflare', template) : join(ROOT, template);
if (!existsSync(join(source, 'package.json'))) stop(`There is no ${host} version of ${template}.`);

const copy = mkdtempSync(join(tmpdir(), `frontmcp-${template}-${host}-`));
copyTracked(source, copy);
if (chrome) useInstalledChrome();

const steps = [
  ['install', 'npm', ['ci', '--no-audit', '--no-fund']],
  ...(frontmcp ? [['FrontMCP packages', 'npm', ['install', '--no-save', '--no-audit', '--no-fund', ...packagesToInstall(frontmcp)]]] : []),
  ['type check', 'npm', ['run', 'typecheck']],
  ['unit tests', 'npm', ['test', '--', '--maxWorkers=2']],
  ['build', 'npm', ['run', 'build']],
  ...(chrome ? [] : [['browser install', 'npx', ['playwright', 'install', 'chromium']]]),
  ['browser tests', 'npm', ['run', 'test:e2e', '--', '--workers=2', '--reporter=line']],
  // A deployment goes here: deploy the copy, then run the browser tests once more with its address as BASE_URL
];

const failed = steps.find((step) => !runStep(step) || (step[0] === 'build' && !hasRuntimePackages()));
if (failed) stop(`FAILED: ${template} on ${host}, at "${failed[0]}". The copy is still in ${copy}`);
rmSync(copy, { recursive: true, force: true });
console.log(`\nPASSED: ${template} on ${host}`);

function readCommand() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { frontmcp: { type: 'string' }, chrome: { type: 'boolean' } } });
  const [name, target] = positionals;
  if (positionals.length !== 2 || !HOSTS.includes(target)) {
    stop('Usage: node scripts/check.mjs <template> <vercel|cloudflare> [--frontmcp <version or folder with .tgz files>] [--chrome]');
  }
  return { template: name, host: target, ...values };
}

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

/** Only the files git knows or would add, so nothing on this computer helps the template along. */
function copyTracked(from, to) {
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: from, encoding: 'utf8' });
  const files = [...new Set(listed.split('\n'))].filter((file) => file && existsSync(join(from, file)));
  for (const file of files) cpSync(join(from, file), join(to, file));
}

function runStep([name, command, args]) {
  console.log(`\n== ${name}: ${command} ${args.join(' ')}`);
  const startedAt = Date.now();
  const { status } = spawnSync(command, args, { cwd: copy, env: environment, stdio: 'inherit' });
  console.log(`== ${name} ${status === 0 ? 'passed' : 'FAILED'} after ${Math.round((Date.now() - startedAt) / 1000)} s`);
  return status === 0;
}

/** FrontMCP loads some packages at run time, where Next.js can't see it. On this computer they are always there, in a deployment they may not be. */
function hasRuntimePackages() {
  const listed = join(copy, '.next/server/app/mcp/[[...path]]/route.js.nft.json');
  if (host !== 'vercel') return true;
  const deployed = readFileSync(listed, 'utf8');
  const { dependencies } = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));
  const missing = ['ioredis', '@upstash/redis'].filter((name) => dependencies[name] && !deployed.includes(`node_modules/${name}/`));
  if (missing.length) console.error(`A deployment would be missing ${missing.join(' and ')}.`);
  return missing.length === 0;
}

/** Runs the browser tests in the Chrome of this computer, so there is no browser to download. */
function useInstalledChrome() {
  const config = join(copy, 'playwright.config.ts');
  const text = readFileSync(config, 'utf8').replaceAll("...devices['Desktop Chrome']", "...devices['Desktop Chrome'], channel: 'chrome'");
  writeFileSync(config, text.replaceAll(", channel: 'chromium'", ''));
}

/** The template's FrontMCP packages, in the version or from the files that were asked for. */
function packagesToInstall(versionOrFolder) {
  const { dependencies } = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));
  const used = Object.keys(dependencies).filter((name) => name.startsWith('@frontmcp/'));
  if (!existsSync(versionOrFolder)) return used.map((name) => `${name}@${versionOrFolder}`);
  return findPackedFiles(resolve(versionOrFolder), used);
}

/** The .tgz files of these packages, and of the FrontMCP packages they need in turn. */
function findPackedFiles(folder, names) {
  const packed = new Map();
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.tgz'))) {
    const path = join(folder, file);
    const manifest = JSON.parse(execFileSync('tar', ['-xzOf', path, 'package/package.json'], { encoding: 'utf8' }));
    packed.set(manifest.name, { path, needs: Object.keys(manifest.dependencies ?? {}) });
  }
  const found = new Set();
  const collect = (name) => {
    const entry = packed.get(name);
    if (!entry || found.has(entry.path)) return;
    found.add(entry.path);
    entry.needs.forEach(collect);
  };
  names.forEach(collect);
  if (found.size === 0) stop(`${folder} has none of ${names.join(', ')}.`);
  return [...found];
}

function findFreePort() {
  return new Promise((done) => {
    const server = createServer().listen(0, () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}
