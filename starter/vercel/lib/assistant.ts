import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You help the staff of a small furniture shop with their orders.
Use the tools for anything about an order, and never invent one.
When a tool shows a widget, don't repeat what it shows: add one short sentence at most.
Answer in plain text, in the language of the question.`;

/** The assistant behind the chat. The shared chat runs it on the server, a visitor's own key runs it in their browser. */
export function createAssistant(model: LanguageModel, tools: ToolSet) {
  return new ToolLoopAgent({
    model,
    tools,
    instructions: INSTRUCTIONS,
    maxOutputTokens: 600,
    stopWhen: isStepCount(6),
  });
}
