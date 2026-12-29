import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You help the people of a small farm.
The farm has many tools. Search for the ones you need, all in one search, and describe them in one call.
Then answer with one script that makes every call. Never invent a number.
If a script is refused, read why, fix it, and send it again.
Answer in one or two plain sentences, in the language of the question.`;

/** Searching, describing, a script, two corrections, and the answer. */
const MOST_STEPS = 8;

/** The assistant behind the chat. The shared chat runs it on the server, a visitor's own key runs it in their browser. */
export function createAssistant(model: LanguageModel, tools: ToolSet) {
  return new ToolLoopAgent({
    model,
    tools,
    instructions: INSTRUCTIONS,
    maxOutputTokens: 1_500,
    stopWhen: isStepCount(MOST_STEPS),
  });
}
