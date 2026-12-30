import { isTextUIPart, safeValidateUIMessages, type UIMessage } from 'ai';

export const MAX_MESSAGE_LENGTH = 1_000;
const MAX_REQUEST_LENGTH = 60_000;
const MAX_MESSAGES = 12;

/** The messages of a chat request, or undefined when it is too large or not a chat. */
export async function readChatMessages(request: Request): Promise<UIMessage[] | undefined> {
  const text = await request.text();
  if (text.length > MAX_REQUEST_LENGTH) return undefined;
  let messages: unknown;
  try {
    messages = (JSON.parse(text) as { messages?: unknown }).messages;
  } catch {
    return undefined;
  }
  const parsed = await safeValidateUIMessages({ messages });
  if (!parsed.success) return undefined;
  const question = parsed.data.at(-1);
  const length = question?.parts.filter(isTextUIPart).reduce((total, part) => total + part.text.length, 0) ?? 0;
  const isQuestion = question?.role === 'user' && question.parts.every(isTextUIPart);
  if (!isQuestion || length === 0 || length > MAX_MESSAGE_LENGTH) return undefined;
  if (parsed.data.some((message) => message.role === 'system')) return undefined;
  return parsed.data.slice(-MAX_MESSAGES);
}
