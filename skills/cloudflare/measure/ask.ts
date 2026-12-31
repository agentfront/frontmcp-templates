import type { MCPClient } from '@ai-sdk/mcp';
import type { LanguageModel } from 'ai';

import { unwrap } from '@/bakery/dough';
import type { MeasuredChat } from '@/bakery/measured';
import { createAssistant } from '@/lib/assistant';
import { listModelTools } from '@/lib/mcp-client';

/** What one chat did: every call that did something, and the pages it read before. */
export interface Chat {
  withRecipe: boolean;
  opened: string[];
  /** The calls without the dough, so two chats that did the same look the same. */
  calls: string[];
  says: string;
  tokens: number;
  baked?: Pick<MeasuredChat, 'steps' | 'dialCelsius' | 'minutes'>;
}

const RECIPE_TOOL = 'open_recipe';

/** Asks once. Without the recipes, the model gets neither the tool that opens them nor the instructions that name them. */
export async function askOnce(model: LanguageModel, client: MCPClient, question: string, withRecipe: boolean): Promise<Chat> {
  const { [RECIPE_TOOL]: recipeTool, ...kitchen } = client.toolsFromDefinitions(await listModelTools(client));
  const assistant = withRecipe ? createAssistant(model, { [RECIPE_TOOL]: recipeTool!, ...kitchen }, client.instructions) : createAssistant(model, kitchen);
  const { steps, text, totalUsage } = await assistant.generate({ prompt: question });

  const chat: Chat = { withRecipe, opened: [], calls: [], says: text.trim(), tokens: totalUsage.totalTokens ?? 0 };
  for (const { toolName, input, output } of steps.flatMap(({ toolResults }) => toolResults)) {
    if ((output as { isError?: boolean }).isError) continue;
    const { dough, ...rest } = input as { dough?: string } & Record<string, unknown>;
    if (toolName === RECIPE_TOOL) {
      chat.opened.push(`${rest.recipe as string}/${(rest.page as string | undefined) ?? 'SKILL.md'}`);
      continue;
    }
    chat.calls.push(`${toolName}(${Object.values(rest).join(', ')})`);
    const baked = toolName === 'bake' && dough ? unwrap(dough) : undefined;
    if (baked) chat.baked = { steps: baked, dialCelsius: rest.dialCelsius as number, minutes: rest.minutes as number };
  }
  return chat;
}

export const countDifferent = (chats: Chat[]) => new Set(chats.map(({ calls }) => calls.join(' '))).size;
