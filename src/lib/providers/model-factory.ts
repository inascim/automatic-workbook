import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

export type AIProviderName = 'claude' | 'openai' | 'gemini';

export function getModel(provider: AIProviderName): LanguageModel {
  switch (provider) {
    case 'claude':
      return anthropic('claude-sonnet-4-5');
    case 'openai':
      return openai('gpt-4o');
    case 'gemini':
      return google('gemini-2.5-flash-preview-05-20');
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
