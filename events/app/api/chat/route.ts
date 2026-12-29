import { Redis } from '@upstash/redis';
import { createAgentUIStreamResponse } from 'ai';
import { checkBotId } from 'botid/server';
import type { NextRequest } from 'next/server';

import { harbourOf } from '@/harbour/cookies';
import { inboxOf } from '@/harbour/page-app';
import { askServer, followRequest } from '@/lib/ai-app';
import { createAssistant, type FollowShip } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { countInRedis, formatWait, HAS_BOT_CHECK, isSharedChatOn, takeMessage, visitorOf } from '@/lib/chat-limits';
import { MAX_MESSAGE_LENGTH, readChatMessages } from '@/lib/chat-messages';
import { connectToMcp } from '@/lib/mcp-client';
import { originOf } from '@/lib/origin';
import { handleServerRequest } from '@/mcp/server';

export const maxDuration = 60;

const MODEL = process.env.CHAT_MODEL ?? 'openai/gpt-6-luna';

const refuse = (status: number, message: string, headers?: HeadersInit) => Response.json({ message }, { status, headers });

/** Reaches the MCP server in this process, with no network request. */
const inProcess: typeof fetch = (input, init) => handleServerRequest(new Request(input, init));

/** The shared chat, on this project's AI Gateway credit. A visitor's own key never comes here: see `lib/own-key.ts`. */
export async function POST(request: NextRequest) {
  if (!isSharedChatOn()) return refuse(403, 'The shared chat is off. Use your own key.');
  if (HAS_BOT_CHECK && (await checkBotId()).isBot) return refuse(403, 'This looks like an automated request. Use your own key.');

  const harbour = await harbourOf(request);
  const accessToken = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!harbour || !accessToken) return refuse(400, 'This browser has no harbour yet. Reload the page.');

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
    const wait = formatWait(reached.retryAfterSeconds);
    return refuse(429, `The shared chat allows ${reached.label}. It starts again in ${wait}.`, {
      'Retry-After': String(reached.retryAfterSeconds),
    });
  }

  const origin = originOf(request);
  const server = `${origin}/mcp`;
  const follow: FollowShip = async (ship) => {
    const { answer } = await askServer(server, accessToken, 'events/subscribe', followRequest(ship, { accessToken, inbox: inboxOf(origin, harbour) }), inProcess);
    if (answer.error) throw new Error(answer.error.message);
    return { until: String(answer.result?.refreshBefore) };
  };
  const client = await connectToMcp(server, accessToken, inProcess);
  return createAgentUIStreamResponse({
    agent: createAssistant(MODEL, await client.tools(), follow),
    uiMessages: messages,
    onError: (error) => {
      console.error('chat failed', error);
      return describeChatError(error);
    },
  });
}
