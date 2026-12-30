import { Redis } from '@upstash/redis';
import { createAgentUIStreamResponse } from 'ai';
import { checkBotId } from 'botid/server';
import type { NextRequest } from 'next/server';

import { findHolder, keyOf } from '@/house/page-keys';
import { siteAddress } from '@/house/site-address';
import { refuse, refuseEarly } from '@/lib/answers';
import { createAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { countInRedis, formatWait, HAS_BOT_CHECK, isSharedChatOn, takeMessage, visitorOf } from '@/lib/chat-limits';
import { MAX_MESSAGE_LENGTH, readChatMessages } from '@/lib/chat-messages';
import { connectToMcp } from '@/lib/mcp-client';
import { handleServerRequest } from '@/mcp/server';

export const maxDuration = 60;

const MODEL = process.env.CHAT_MODEL ?? 'openai/gpt-6-luna';

/** Reaches the MCP server in this process, with no network request. */
const inProcess: typeof fetch = (input, init) => handleServerRequest(new Request(input, init));

/** The shared chat, on this project's AI Gateway credit. A visitor's own AI key never comes here: see `lib/own-key.ts`. */
export async function POST(request: NextRequest) {
  if (!isSharedChatOn()) return refuse(403, 'The shared chat is off. Use your own key.');
  const refusal = refuseEarly(request);
  if (refusal) return refusal;
  if (HAS_BOT_CHECK && (await checkBotId()).isBot) return refuse(403, 'This looks like an automated request. Use your own key.');

  // The header only chooses among the keys this browser holds
  const holder = findHolder(request.headers.get('x-ask-as') ?? '');
  const token = holder && keyOf(request, holder);
  if (!token) return refuse(401, 'This page has no key for that person. Sign in first.');

  const messages = await readChatMessages(request);
  if (!messages) return refuse(400, `Send a question of up to ${MAX_MESSAGE_LENGTH.toLocaleString('en-US')} characters.`);

  let reached;
  try {
    reached = await takeMessage(countInRedis(Redis.fromEnv()), visitorOf(request));
  } catch (error) {
    console.error('the chat limits could not be read', error);
    return refuse(503, 'The shared chat is not available right now. Use your own key.');
  }
  if (reached) {
    const response = refuse(429, `The shared chat allows ${reached.label}. It starts again in ${formatWait(reached.retryAfterSeconds)}.`);
    response.headers.set('Retry-After', String(reached.retryAfterSeconds));
    return response;
  }

  const client = await connectToMcp(`${siteAddress()}/mcp`, token, inProcess);
  return createAgentUIStreamResponse({
    agent: createAssistant(MODEL, await client.tools()),
    uiMessages: messages,
    onError: (error) => {
      console.error('chat failed', error);
      return describeChatError(error);
    },
  });
}
