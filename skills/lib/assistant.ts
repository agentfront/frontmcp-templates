import type { MCPClient } from '@ai-sdk/mcp';
import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

import { listModelTools } from './mcp-client';

/** Nothing here names the bakery or its recipes. What the model knows about them comes from the server. */
const INSTRUCTIONS = `You are a helpful assistant with tools.
Do what the person asks with the tools, without asking back, and never invent what a tool answered.
Then answer in one to three plain sentences, in the language of the question.`;

/** Two pages of a recipe, its ten steps, a few detours, and the answer. */
const MOST_STEPS = 18;

/** The assistant behind the chat. The shared chat runs it on the server, a visitor's own key runs it in their browser. */
export function createAssistant(model: LanguageModel, tools: ToolSet, instructionsOfServer = '') {
  return new ToolLoopAgent({
    model,
    tools,
    instructions: `${INSTRUCTIONS}\n${instructionsOfServer}`.trim(),
    maxOutputTokens: 1200,
    stopWhen: isStepCount(MOST_STEPS),
  });
}

/** Gives a model what any AI app gives it: the instructions of the server, and its tools. */
export async function openAssistant(model: LanguageModel, client: MCPClient) {
  return createAssistant(model, client.toolsFromDefinitions(await listModelTools(client)), client.instructions);
}
