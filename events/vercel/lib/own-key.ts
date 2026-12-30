import { APICallError, DirectChatTransport, type ChatTransport, type LanguageModel, type UIMessage } from 'ai';

import { createAssistant } from './assistant';
import { connectFromBrowser } from './browser-client';
import { follow } from './page-app';
import { PROVIDERS, type ProviderId } from './providers';

async function createModel(provider: ProviderId, apiKey: string): Promise<LanguageModel> {
  const { model } = PROVIDERS.find((candidate) => candidate.id === provider)!;
  switch (provider) {
    case 'openai':
      return (await import('@ai-sdk/openai')).createOpenAI({ apiKey })(model);
    case 'anthropic': {
      const headers = { 'anthropic-dangerous-direct-browser-access': 'true' };
      return (await import('@ai-sdk/anthropic')).createAnthropic({ apiKey, headers })(model);
    }
    case 'google':
      return (await import('@ai-sdk/google')).createGoogleGenerativeAI({ apiKey })(model);
    case 'openrouter':
      return (await import('@openrouter/ai-sdk-provider')).createOpenRouter({ apiKey })(model);
  }
}

/** Runs the chat in the browser: the key goes to the provider and nowhere else. This app only sees the tool calls. */
export async function createOwnKeyTransport(provider: ProviderId, apiKey: string): Promise<ChatTransport<UIMessage>> {
  const [model, client] = await Promise.all([createModel(provider, apiKey), connectFromBrowser()]);
  const agent = createAssistant(model, await client.tools(), async (ship) => ({ until: String((await follow(ship)).answer.result?.refreshBefore) }));
  return new DirectChatTransport({ agent, onError: describeError }) as ChatTransport<UIMessage>;
}

function describeError(error: unknown): string {
  if (!APICallError.isInstance(error)) return 'The provider could not be reached.';
  if (error.statusCode === 401 || error.statusCode === 403) return 'The provider refused this key. Check it and try again.';
  if (error.statusCode === 429) return 'The provider says this key has reached a limit.';
  return `The provider answered with an error (${error.statusCode ?? 'no answer'}).`;
}
