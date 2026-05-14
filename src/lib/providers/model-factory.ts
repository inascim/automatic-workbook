import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

export type AIProviderName = 'claude' | 'openai' | 'gemini';

export function getModel(provider: AIProviderName): LanguageModel {
  switch (provider) {
    case 'claude':
      return anthropic('claude-haiku-4-5-20251001');
    case 'openai':
      return openai('gpt-4o');
    case 'gemini':
      return google('gemini-2.0-flash');
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
