import { APICallError, DirectChatTransport, type ChatTransport, type UIMessage } from 'ai';

import { openAssistant } from './assistant';
import { connectFromBrowser } from './browser-client';
import { createModel } from './models';
import type { ProviderId } from './providers';

/** Runs the chat in the browser: the key goes to the provider and nowhere else. This app only sees the tool calls. */
export async function createOwnKeyTransport(provider: ProviderId, apiKey: string): Promise<ChatTransport<UIMessage>> {
  const [model, client] = await Promise.all([createModel(provider, apiKey), connectFromBrowser()]);
  return new DirectChatTransport({ agent: await openAssistant(model, client), onError: describeError }) as ChatTransport<UIMessage>;
}

function describeError(error: unknown): string {
  if (!APICallError.isInstance(error)) return 'The provider could not be reached.';
  if (error.statusCode === 401 || error.statusCode === 403) return 'The provider refused this key. Check it and try again.';
  if (error.statusCode === 429) return 'The provider says this key has reached a limit.';
  return `The provider answered with an error (${error.statusCode ?? 'no answer'}).`;
}
