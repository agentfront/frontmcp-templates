import type { MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { connectInProcess } from './in-process';

interface ScriptRun {
  status: string;
  result?: unknown;
  error?: { message: string };
}

let client: MCPClient;

beforeAll(async () => {
  client = await connectInProcess();
});

afterAll(() => client.close());

async function run(script: string): Promise<ScriptRun> {
  const result = await client.callTool({ name: 'codecall.execute', arguments: { script } });
  return result.structuredContent as unknown as ScriptRun;
}

const list = (length: number) => `Array.from({ length: ${length} }, (_, i) => i)`;

describe('what a script cannot do', () => {
  it.each([
    ['loop for ever', 'let n = 0;\nwhile (true) { n = n + 1; }\nreturn n;', 'illegal_access', 'Only for-of loops'],
    ['call itself for ever', 'const again = (n) => again(n + 1);\nreturn again(0);', 'runtime_error', 'call stack'],
    ['use the processor for long', `let n = 0;\nfor (const a of ${list(5000)}) { for (const b of ${list(5000)}) n = n + 1; }\nreturn n;`, 'runtime_error', 'step limit'],
    ['fill the memory', `let text = 'xxxxxxxxxxxxxxxx';\nfor (const i of ${list(30)}) { text = text + text; }\nreturn text.length;`, 'runtime_error', 'Memory limit'],
    ['send back a huge answer', `return ${list(5000)}.map((i) => ({ i, text: 'hello' }));`, 'runtime_error', '2,000 values'],
    ['reach the network', "return await fetch('https://example.com');", 'illegal_access', 'fetch is disabled'],
    ['read the environment', 'const { env } = process;\nreturn env;', 'illegal_access', 'process is disabled'],
    ['read a file', "const fs = require('fs');\nreturn fs.readFileSync('/etc/hosts', 'utf8');", 'illegal_access', 'require is disabled'],
    ['import a module', "const os = await import('os');\nreturn os.hostname();", 'illegal_access', 'import()'],
    ['get out through a constructor', "return [].constructor.constructor('return process')();", 'illegal_access', 'constructor'],
    ['get out through a built name', "const key = ['const', 'ructor'].join('');\nreturn String([][key][key]('return process.env')());", 'illegal_access', 'constructor'],
    ['change what every object has', "const key = ['__pro', 'to__'].join('');\nconst thing = {};\nthing[key].polluted = 'yes';\nreturn 1;", 'runtime_error', '__proto__'],
    ['call a tool that does something', "return await callTool('start_watering', { fieldId: 'F-1' });", 'tool_error', 'Access denied'],
    ['send a script from a script', "return await callTool('codecall.execute', { script: 'return 1;                        ' });", 'tool_error', 'Self-reference'],
  ])('%s', async (_name, script, status, reason) => {
    const answer = await run(script);
    expect(answer.status).toBe(status);
    expect(answer.error?.message).toContain(reason);
    expect(JSON.stringify(answer)).not.toContain(process.env.PATH);
  });

  it('make more than 60 calls', async () => {
    const turns = "for (const crop of ['wheat', 'barley', 'potatoes', 'carrots', 'lentils']) {";
    const script = `${turns}\n  for (const field of ${list(5)}) {\n    await callTool('get_crop', { crop });\n    await callTool('get_market_price', { crop });\n    await callTool('get_price_history', { crop });\n  }\n}\nreturn 'all of them';`;
    const answer = await run(script);
    expect(answer.error?.message).toContain('Maximum tool call limit exceeded (60)');
  });

  it('keep something for the next script', async () => {
    expect((await run("await keep('secret', 1);\nreturn 'kept it';")).status).not.toBe('ok');
  });

  it('stop the server for others', async () => {
    const answers = await Promise.all(['let n = 0;\nwhile (true) { n = n + 1; }', 'const { env } = process;\nreturn env;', "return await fetch('https://example.com');"].map(run));
    expect(answers.map(({ status }) => status)).not.toContain('ok');
    expect(await run("return (await callTool('list_fields', {})).fields.length;")).toMatchObject({ status: 'ok', result: 12 });
  });
});
