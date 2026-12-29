import { isStepCount, tool, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';
import { z } from 'zod';

import { SHIP_NAMES, type ShipName } from '@/mcp/ships';

import type { Letter } from './harbour-view';

const INSTRUCTIONS = `You help at a small harbour. Never invent a ship, a cargo or an answer.
When somebody wants to know when a ship comes in, look it up with get_ship first. If it is in already, say so. If not, call follow_ship, and say in one sentence that you will tell them.
A message that starts with [event] was not written by the person. The harbour server sent it, because a ship they asked about came in. Tell them the news in one sentence, with the ship, the pier and the cargo, and don't thank them for it.
Answer in one or two plain sentences, in the language of the question.`;

/** Looking a ship up, following a few, and the answer. */
const MOST_STEPS = 6;

/** Subscribes to a ship, and says until when. */
export type FollowShip = (ship: ShipName) => Promise<{ until: string }>;

/** The assistant behind the chat. The app follows a ship by itself, as ChatGPT does: that is no tool of the server. */
export function createAssistant(model: LanguageModel, tools: ToolSet, follow: FollowShip) {
  return new ToolLoopAgent({
    model,
    tools: {
      ...tools,
      follow_ship: tool({
        description: 'Ask the harbour server to write to this chat when a ship comes in. Nothing else has to be done after that.',
        inputSchema: z.object({ ship: z.enum(SHIP_NAMES) }),
        execute: async ({ ship }) => ({ ship, ...(await follow(ship)) }),
      }),
    },
    instructions: INSTRUCTIONS,
    maxOutputTokens: 600,
    stopWhen: isStepCount(MOST_STEPS),
  });
}

/** What the model reads when a letter came. */
export const describeForModel = ({ event, data }: Letter) => `[event] ${event} ${JSON.stringify(data)}`;
