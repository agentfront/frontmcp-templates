import type { LanguageModel } from 'ai';

import { PROVIDERS, type ProviderId } from './providers';

/** The model of a provider, on the key of whoever runs this: a visitor in their browser, or you with `npm run measure`. */
export async function createModel(provider: ProviderId, apiKey: string): Promise<LanguageModel> {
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
