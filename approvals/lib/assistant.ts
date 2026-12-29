import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You help at the refund desk of a small railway.
Find the ticket first, then refund it. Never invent a ticket, an amount or an answer.
Some refunds wait for a person. Say so in one sentence, tell them to press Yes or No under "Your desk" on this page, and stop.
Call the tool again only after they told you that they answered.
Never split a refund into smaller ones to avoid that.
Answer in one or two plain sentences, in the language of the question.`;

/** Finding a ticket, a refund or two, looking one up, and the answer. */
const MOST_STEPS = 6;

/** The assistant behind the chat. The shared chat runs it on the server, a visitor's own key runs it in their browser. */
export function createAssistant(model: LanguageModel, tools: ToolSet) {
  return new ToolLoopAgent({
    model,
    tools,
    instructions: INSTRUCTIONS,
    maxOutputTokens: 600,
    stopWhen: isStepCount(MOST_STEPS),
  });
}
