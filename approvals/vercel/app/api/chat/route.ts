import { Redis } from '@upstash/redis';
import { createAgentUIStreamResponse } from 'ai';
import { checkBotId } from 'botid/server';
import type { NextRequest } from 'next/server';

import { deskOfBrowser, modeOf } from '@/desk/access';
import { MAIN_DESK } from '@/desk/store';
import { createAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { countInRedis, formatWait, HAS_BOT_CHECK, isSharedChatOn, takeMessage, visitorOf } from '@/lib/chat-limits';
import { MAX_MESSAGE_LENGTH, readChatMessages } from '@/lib/chat-messages';
import { originOf } from '@/lib/origin';
import { connectInProcess } from '@/lib/server-tools';

export const maxDuration = 60;

const MODEL = process.env.CHAT_MODEL ?? 'openai/gpt-6-luna';

const refuse = (status: number, message: string, headers?: HeadersInit) => Response.json({ message }, { status, headers });

/** The shared chat, on this project's AI Gateway credit. A visitor's own key never comes here: see `lib/own-key.ts`. */
export async function POST(request: NextRequest) {
  if (!isSharedChatOn()) return refuse(403, 'The shared chat is off. Use your own key.');
  if (HAS_BOT_CHECK && (await checkBotId()).isBot) return refuse(403, 'This looks like an automated request. Use your own key.');

  const desk = modeOf() === 'password' ? MAIN_DESK : await deskOfBrowser((name) => request.cookies.get(name)?.value);
  if (!desk) return refuse(400, 'This browser has no desk yet. Reload the page.');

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

  const client = await connectInProcess(desk, originOf(request));
  return createAgentUIStreamResponse({
    agent: createAssistant(MODEL, await client.tools()),
    uiMessages: messages,
    onError: (error) => {
      console.error('chat failed', error);
      return describeChatError(error);
    },
  });
}
