import type { ProviderDefinition, ProviderId } from '../types';

/**
 * BYOK provider presets. These values only prefill the Settings form —
 * no provider is contacted and no credential leaves the browser.
 */
export const PROVIDERS: readonly ProviderDefinition[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    description: 'DeepSeek chat and reasoning models through an OpenAI-compatible API.',
    defaultEndpoint: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    keyPlaceholder: 'sk-…',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    description: 'GPT models served by the OpenAI platform.',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    keyPlaceholder: 'sk-…',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    description: 'Claude models served by the Anthropic API.',
    defaultEndpoint: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    keyPlaceholder: 'sk-ant-…',
  },
  {
    id: 'google',
    label: 'Google',
    description: 'Gemini models through the Google Generative Language API.',
    defaultEndpoint: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.0-flash',
    keyPlaceholder: 'AIza…',
  },
  {
    id: 'custom',
    label: 'Custom / OpenAI-compatible',
    description: 'Any OpenAI-compatible endpoint, including a local gateway.',
    defaultEndpoint: '',
    defaultModel: '',
    keyPlaceholder: 'Provider API key',
  },
];

export function getProvider(id: ProviderId): ProviderDefinition {
  const provider = PROVIDERS.find((option) => option.id === id);
  if (!provider) {
    throw new Error(`Unsupported provider: ${id}`);
  }
  return provider;
}
