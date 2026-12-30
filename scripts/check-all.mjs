/**
 * Tests every project of every starter, one after the other, each from a clean copy. See check.mjs.
 * node scripts/check-all.mjs [--shard <1/4>] [--frontmcp <version, or a folder with .tgz files>] [--chrome]
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { PROJECTS } from './projects.mjs';

const { values } = parseArgs({ options: { shard: { type: 'string', default: '1/1' }, frontmcp: { type: 'string' }, chrome: { type: 'boolean' } } });
const [shard, shards] = values.shard.split('/').map(Number);
if (!(shard >= 1 && shard <= shards)) throw new Error('Write --shard as 1/4: the first of four parts.');

const projects = PROJECTS.filter((_, index) => index % shards === shard - 1);
if (projects.length === 0) throw new Error(`Part ${values.shard} has no project to test.`);

const options = [...(values.frontmcp ? ['--frontmcp', values.frontmcp] : []), ...(values.chrome ? ['--chrome'] : [])];
const results = projects.map(({ starter, host }) => {
  const startedAt = Date.now();
  const { status } = spawnSync(process.execPath, [join(import.meta.dirname, 'check.mjs'), starter, host, ...options], { stdio: 'inherit' });
  return { name: `${starter} on ${host}`, passed: status === 0, seconds: Math.round((Date.now() - startedAt) / 1000) };
});

const rows = results.map(({ name, passed, seconds }) => `| ${name} | ${passed ? 'passed' : '**FAILED**'} | ${seconds} s |`);
const summary = [`| Starter, with FrontMCP ${values.frontmcp ?? 'as in its package.json'} | Result | Time |`, '| --- | --- | --- |', ...rows, ''].join('\n');
console.log(`\n${summary}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
process.exit(results.every(({ passed }) => passed) ? 0 : 1);
