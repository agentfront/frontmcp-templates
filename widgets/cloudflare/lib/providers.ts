export const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', model: 'gpt-6-luna', origin: 'https://api.openai.com', keyPage: 'https://platform.openai.com/api-keys' },
  { id: 'anthropic', name: 'Anthropic', model: 'claude-haiku-5-5', origin: 'https://api.anthropic.com', keyPage: 'https://platform.claude.com/settings/keys' },
  { id: 'google', name: 'Google', model: 'gemini-3.8-flash', origin: 'https://generativelanguage.googleapis.com', keyPage: 'https://aistudio.google.com/apikey' },
  { id: 'openrouter', name: 'OpenRouter', model: 'openai/gpt-6-luna', origin: 'https://openrouter.ai', keyPage: 'https://openrouter.ai/settings/keys' },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]['id'];

export const PROVIDER_ORIGINS = PROVIDERS.map((provider) => provider.origin);
