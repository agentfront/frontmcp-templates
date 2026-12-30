import { sleep } from 'workflow';

/** Each step may take minutes, and the whole work days. A step that is done is not repeated. */
export async function writeReport(topic: string) {
  'use workflow';
  const facts = await collectFacts(topic);
  await sleep('30 seconds');
  return await writeText(topic, facts);
}

async function collectFacts(topic: string): Promise<string[]> {
  'use step';
  // Ask your database or an API here
  return [`${topic} went up by 4 percent.`, 'Most of it came in the last week.'];
}

async function writeText(topic: string, facts: string[]): Promise<string> {
  'use step';
  return [`Report about ${topic}`, ...facts].join('\n');
}
