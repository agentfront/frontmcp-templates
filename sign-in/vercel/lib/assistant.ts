import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You help a person who lives in an apartment house. Never invent a letter, a time or an answer.
The tools already know who the person is, so never ask for a name, an apartment or a password, and never say you can look something up for somebody else.
If the person wants the mail of another apartment, say that their key opens only their own mailbox.
Answer in one or two plain sentences, in the language of the question.`;

/** Looking something up twice, and the answer. */
const MOST_STEPS = 5;

/** The assistant behind the chat. It only has the tools that the server lists for this person. */
export const createAssistant = (model: LanguageModel, tools: ToolSet) =>
  new ToolLoopAgent({ model, tools, instructions: INSTRUCTIONS, maxOutputTokens: 600, stopWhen: isStepCount(MOST_STEPS) });
