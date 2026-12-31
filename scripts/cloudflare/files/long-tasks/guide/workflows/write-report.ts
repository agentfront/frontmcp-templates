import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';

/** Each step may take minutes, and the whole work days. A step that is done is not repeated. */
export class WriteReport extends WorkflowEntrypoint<unknown, { topic: string }> {
  override async run({ payload: { topic } }: Readonly<WorkflowEvent<{ topic: string }>>, step: WorkflowStep) {
    const facts = await step.do('collect facts', () => collectFacts(topic));
    await step.sleep('think about them', '30 seconds');
    return step.do('write the text', async () => [`Report about ${topic}`, ...facts].join('\n'));
  }
}

async function collectFacts(topic: string): Promise<string[]> {
  // Ask your database or an API here
  return [`${topic} went up by 4 percent.`, 'Most of it came in the last week.'];
}
