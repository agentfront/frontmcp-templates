/**
 * Tests one template from a clean copy, as someone who just downloaded it.
 * node scripts/check.mjs <template> <vercel|cloudflare|node|cli> [--frontmcp <version, or a folder with .tgz files>] [--chrome]
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { HOSTS, ROOT } from './projects.mjs';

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
const source = join(ROOT, template, host);
if (!existsSync(join(source, 'package.json'))) stop(`There is no ${host} version of ${template}.`);

const copy = mkdtempSync(join(tmpdir(), `frontmcp-${template}-${host}-`));
copyTracked(source, copy);
const hasPage = existsSync(join(copy, 'playwright.config.ts'));
if (chrome && hasPage) useInstalledChrome();

const steps = [
  ['install', 'npm', ['ci', '--no-audit', '--no-fund']],
  ...(frontmcp ? [['FrontMCP packages', 'npm', ['install', '--no-save', '--no-audit', '--no-fund', ...packagesToInstall(frontmcp)]]] : []),
  ['type check', 'npm', ['run', 'typecheck']],
  ['unit tests', 'npm', ['test', '--', '--maxWorkers=2']],
  ['build', 'npm', ['run', 'build']],
  ...(chrome || !hasPage ? [] : [['browser install', 'npx', ['playwright', 'install', 'chromium']]]),
  hasPage
    ? ['browser tests', 'npm', ['run', 'test:e2e', '--', '--workers=2', '--reporter=line']]
    : ['tests of what was built', 'npm', ['run', 'test:e2e']],
  // A deployment goes here: deploy the copy, then run the browser tests once more with its address as BASE_URL
];

const failed = steps.find((step) => !runStep(step) || !isGoodAfter(step[0]))?.[0] ?? (await findMissingWidget()) ?? (await findImageProblem());
if (failed) stop(`FAILED: ${template} on ${host}, at "${failed}". The copy is still in ${copy}`);
rmSync(copy, { recursive: true, force: true });
console.log(`\nPASSED: ${template} on ${host}${isImageSkipped() ? ', WITHOUT its Docker image: no Docker answers here' : ''}`);

function readCommand() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { frontmcp: { type: 'string' }, chrome: { type: 'boolean' } } });
  const [name, target] = positionals;
  if (positionals.length !== 2 || !HOSTS.includes(target)) {
    stop('Usage: node scripts/check.mjs <template> <vercel|cloudflare|node|cli> [--frontmcp <version or folder with .tgz files>] [--chrome]');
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

/** npm refuses packages of another version next to the ones they replace. Everything else stays at the version of the lock file. */
function removeFrontMcpPackages() {
  for (const path of ['@frontmcp', 'frontmcp', '.package-lock.json']) rmSync(join(copy, 'node_modules', path), { recursive: true, force: true });
  const lockFile = join(copy, 'package-lock.json');
  const lock = JSON.parse(readFileSync(lockFile, 'utf8'));
  const others = Object.entries(lock.packages).filter(([path]) => !/(^|\/)node_modules\/(@frontmcp|frontmcp)(\/|$)/.test(path));
  writeFileSync(lockFile, JSON.stringify({ ...lock, packages: Object.fromEntries(others) }, null, 2));
}

function runStep([name, command, args, env = {}]) {
  if (name === 'FrontMCP packages') removeFrontMcpPackages();
  console.log(`\n== ${name}: ${command} ${args.join(' ')}`);
  const startedAt = Date.now();
  const { status } = spawnSync(command, args, { cwd: copy, env: { ...environment, ...env }, stdio: 'inherit' });
  console.log(`== ${name} ${status === 0 ? 'passed' : 'FAILED'} after ${Math.round((Date.now() - startedAt) / 1000)} s`);
  return status === 0;
}

function isGoodAfter(step) {
  if (step === 'FrontMCP packages') return hasOnlyGivenPackages();
  return step !== 'build' || hasRuntimePackages();
}

/** With a folder of packages, one that comes from npm instead would test the wrong code. Only the command line tool may be missing in the folder. */
function hasOnlyGivenPackages() {
  if (!existsSync(frontmcp)) return true;
  const { packages } = JSON.parse(readFileSync(join(copy, 'node_modules/.package-lock.json'), 'utf8'));
  const fromNpm = Object.entries(packages)
    .filter(([path, { resolved }]) => /node_modules\/(@frontmcp\/[^/]+|frontmcp)$/.test(path) && !resolved?.startsWith('file:'))
    .map(([path]) => path);
  const hasCommand = readPackedFiles(resolve(frontmcp)).has('frontmcp');
  const foreign = fromNpm.filter((path) => hasCommand || !/\/(frontmcp|@frontmcp\/skills)$/.test(path));
  if (fromNpm.length) console.log(`These came from npm, not from ${frontmcp}: ${fromNpm.join(', ')}`);
  return foreign.length === 0;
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

/**
 * FrontMCP builds a React widget when the server starts. A deployment that is missing a package for it answers with an empty page.
 * So this starts the server in an empty folder, with only the files that Next.js would deploy, and reads every widget.
 */
async function findMissingWidget() {
  const { dependencies } = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));
  if (host !== 'vercel' || !dependencies['@frontmcp/ui']) return undefined;
  const config = join(copy, 'next.config.ts');
  writeFileSync(config, readFileSync(config, 'utf8').replace('NextConfig = {', "NextConfig = {\n  output: 'standalone',"));
  if (!runStep(['build with the deployed files only', 'npm', ['run', 'build']])) return 'build with the deployed files only';

  const deployed = mkdtempSync(join(tmpdir(), 'frontmcp-deployed-'));
  cpSync(join(copy, '.next/standalone'), deployed, { recursive: true, verbatimSymlinks: true });
  const server = spawn(process.execPath, ['server.js'], { cwd: deployed, env: { ...environment, NODE_ENV: 'production', MEMORY_STORE: 'on' }, stdio: 'ignore' });
  try {
    const { tools } = await askDeployed('tools/list');
    const uris = tools.flatMap(({ _meta }) => _meta?.ui?.resourceUri ?? []);
    for (const uri of uris) {
      const { contents } = await askDeployed('resources/read', { uri });
      const [, code = ''] = contents[0].text.split('<script type="module">');
      const isBuilt = code.indexOf('</script>') > 10_000;
      console.log(`== ${uri} in a deployment: ${contents[0].text.length} characters, ${isBuilt ? 'with' : 'WITHOUT'} the code of the widget`);
      if (!isBuilt) return `${uri} in a deployment`;
    }
    return uris.length > 0 ? undefined : 'the list of widgets in a deployment';
  } finally {
    server.kill();
    rmSync(deployed, { recursive: true, force: true });
  }
}

/** Asks the server as an app that shows widgets. It may still be starting. */
async function askDeployed(method, params = {}, triesLeft = 40) {
  const capabilities = { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html;profile=mcp-app'] } } };
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientInfo': { name: 'check', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': capabilities };
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2026-07-28', 'mcp-method': method, ...(params.uri && { 'mcp-name': params.uri }) };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta } });
  const response = await fetch(`http://localhost:${port}/mcp`, { method: 'POST', headers, body }).catch(() => undefined);
  if (!response && triesLeft > 0) return pause(250).then(() => askDeployed(method, params, triesLeft - 1));
  const text = (await response?.text()) ?? '';
  const { result, error } = JSON.parse(text.split('\n').find((line) => line.startsWith('data: '))?.slice(6) ?? (text || '{}'));
  if (!result) throw new Error(`The deployed server did not answer ${method}: ${error?.message ?? response?.status}`);
  return result;
}

function isImageSkipped() {
  return existsSync(join(source, 'Dockerfile')) && spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0;
}

/** Builds the Docker image, starts it, and runs the tests of what was built against it. */
async function findImageProblem() {
  if (!existsSync(join(copy, 'Dockerfile'))) return undefined;
  if (isImageSkipped()) return void console.log('\n== Docker image: SKIPPED, because no Docker answers on this computer');
  if (frontmcp && !putPackagesInImage()) return 'FrontMCP packages for the Docker image';
  const name = `frontmcp-check-${template}-${port}`;
  const docker = (...args) => spawnSync('docker', args, { encoding: 'utf8' }).stdout.trim();
  try {
    if (!runStep(['Docker image', 'docker', ['build', '--tag', name, '.']])) return 'Docker image';
    if (!runStep(['Docker container', 'docker', ['run', '--detach', '--name', name, '--publish', `127.0.0.1:${port}:3000`, name]])) return 'Docker container';
    if (!runStep(['tests of the container', 'npm', ['run', 'test:e2e'], { SERVER_URL: `http://localhost:${port}` }])) return 'tests of the container';
    if (!(Number(docker('exec', name, 'id', '-u')) > 0)) return 'user of the container, which is root';
    for (let tries = 0; tries < 45 && docker('inspect', '--format', '{{.State.Health.Status}}', name) === 'starting'; tries++) await pause(1_000);
    const health = docker('inspect', '--format', '{{.State.Health.Status}}', name);
    console.log(`== The container says that it is ${health}`);
    return health === 'healthy' ? undefined : 'health check of the container';
  } finally {
    spawnSync('docker', ['logs', '--tail', '20', name], { stdio: 'inherit' });
    spawnSync('docker', ['rm', '--force', name], { stdio: 'ignore' });
    spawnSync('docker', ['rmi', '--force', name], { stdio: 'ignore' });
  }
}

/** The image installs its packages itself, so its package.json has to name the ones that were asked for. */
function putPackagesInImage() {
  let packages = packagesToInstall(frontmcp);
  if (existsSync(frontmcp)) {
    mkdirSync(join(copy, 'packed'));
    packages = packages.map((path) => {
      cpSync(path, join(copy, 'packed', basename(path)));
      return `./packed/${basename(path)}`;
    });
    const dockerfile = join(copy, 'Dockerfile');
    writeFileSync(dockerfile, readFileSync(dockerfile, 'utf8').replace('RUN npm ci\n', 'COPY packed ./packed\nRUN npm ci\n'));
  }
  return runStep(['FrontMCP packages for the Docker image', 'npm', ['install', '--package-lock-only', '--save-exact', '--no-audit', '--no-fund', ...packages]]);
}

/** Runs the browser tests in the Chrome of this computer, so there is no browser to download. */
function useInstalledChrome() {
  const config = join(copy, 'playwright.config.ts');
  const text = readFileSync(config, 'utf8').replaceAll("...devices['Desktop Chrome']", "...devices['Desktop Chrome'], channel: 'chrome'");
  writeFileSync(config, text.replaceAll(", channel: 'chromium'", ''));
}

/** The template's FrontMCP packages, in the version or from the files that were asked for. */
function packagesToInstall(versionOrFolder) {
  const { dependencies, devDependencies } = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));
  const used = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => name.startsWith('@frontmcp/') || name === 'frontmcp');
  if (!existsSync(versionOrFolder)) return used.map((name) => `${name}@${versionOrFolder}`);
  return findPackedFiles(resolve(versionOrFolder), used);
}

function readPackedFiles(folder) {
  const packed = new Map();
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.tgz'))) {
    const path = join(folder, file);
    const manifest = JSON.parse(execFileSync('tar', ['-xzOf', path, 'package/package.json'], { encoding: 'utf8' }));
    packed.set(manifest.name, { path, needs: Object.keys(manifest.dependencies ?? {}) });
  }
  return packed;
}

/** The .tgz files of these packages, and of the FrontMCP packages they need in turn. */
function findPackedFiles(folder, names) {
  const packed = readPackedFiles(folder);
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

/** Some tests also listen on the ports after this one. Below 32768, no outgoing connection takes one of them in between. */
async function findFreePort() {
  for (;;) {
    const first = 20_000 + Math.floor(Math.random() * 12_000);
    const free = await Promise.all(Array.from({ length: 20 }, (_, place) => isFree(first + place)));
    if (free.every(Boolean)) return first;
  }
}

function isFree(port) {
  return new Promise((done) => {
    const server = createServer().once('error', () => done(false));
    server.listen(port, () => server.close(() => done(true)));
  });
}
