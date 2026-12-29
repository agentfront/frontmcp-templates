import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You are at the front desk of a small hotel.
Use the tools for anything about a room or a booking, and never invent one. If no tool can do what is asked, say so.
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
