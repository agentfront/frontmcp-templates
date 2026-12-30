import { Redis } from '@upstash/redis';
import { createAgentUIStreamResponse } from 'ai';
import { checkBotId } from 'botid/server';

import { createAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { countInRedis, formatWait, HAS_BOT_CHECK, isSharedChatOn, takeMessage, visitorOf } from '@/lib/chat-limits';
import { MAX_MESSAGE_LENGTH, readChatMessages } from '@/lib/chat-messages';
import { listModelTools } from '@/lib/mcp-client';
import { connectInProcess } from '@/lib/server-tools';
import { TELESCOPE_HEADER } from '@/observatory/telescope';

export const maxDuration = 60;

const MODEL = process.env.CHAT_MODEL ?? 'openai/gpt-6-luna';

const refuse = (status: number, message: string, headers?: HeadersInit) => Response.json({ message }, { status, headers });

/** The shared chat, on this project's AI Gateway credit. A visitor's own key never comes here: see `lib/own-key.ts`. */
export async function POST(request: Request) {
  if (!isSharedChatOn()) return refuse(403, 'The shared chat is off. Use your own key.');
  if (HAS_BOT_CHECK && (await checkBotId()).isBot) return refuse(403, 'This looks like an automated request. Use your own key.');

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

  const client = await connectInProcess({ headers: { [TELESCOPE_HEADER]: request.headers.get(TELESCOPE_HEADER) ?? '' } });
  return createAgentUIStreamResponse({
    agent: createAssistant(MODEL, client.toolsFromDefinitions(await listModelTools(client))),
    uiMessages: messages,
    onError: (error) => {
      console.error('chat failed', error);
      return describeChatError(error);
    },
  });
}
