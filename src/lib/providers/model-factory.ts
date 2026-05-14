import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

export type AIProviderName = 'claude' | 'openai' | 'gemini';

export function getModel(provider: AIProviderName): LanguageModel {
  switch (provider) {
    case 'claude':
      return anthropic('claude-3-5-sonnet-20241022');
    case 'openai':
      return openai('gpt-4o');
    case 'gemini':
      return google('gemini-2.0-flash-exp');
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
