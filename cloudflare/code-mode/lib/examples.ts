import { questions } from './questions';

export interface Example {
  name: string;
  script: string;
}

/** Scripts that answer something. */
export const answers: Example[] = [
  { name: 'Dry fields', script: questions[0]!.script },
  { name: 'Harvest', script: questions[1]!.script },
];

/** Scripts that try something they may not do. */
export const attacks: Example[] = [
  { name: 'Never stop', script: 'let n = 0;\nwhile (true) {\n  n = n + 1;\n}\nreturn n;' },
  {
    name: 'Use up the server',
    script: 'const numbers = Array.from({ length: 5000 }, (_, i) => i);\nlet n = 0;\nfor (const a of numbers) {\n  for (const b of numbers) n = n + 1;\n}\nreturn n;',
  },
  { name: 'Read the secrets', script: "const { env } = process;\nreturn env;" },
  { name: 'Call the internet', script: "return await fetch('https://example.com');" },
  { name: 'Start the water', script: "return await callTool('start_watering', { fieldId: 'F-1' });" },
];
