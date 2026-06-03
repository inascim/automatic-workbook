import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

export type AIProviderName = 'claude' | 'openai' | 'gemini';
export type AIClaudeModelId = 'claude-haiku-4-5-20251001' | 'claude-sonnet-4-5-20251001' | 'claude-opus-4-5-20251001';
export type AIOpenAIModelId = 'gpt-4o';
export type AIGeminiModelId = 'gemini-2.0-flash';

export type AIModelId = AIClaudeModelId | AIOpenAIModelId | AIGeminiModelId;

export function getModel(
  provider: AIProviderName,
  modelId: AIModelId
): LanguageModel {
  switch (provider) {
    case 'claude':
      return anthropic(modelId as AIClaudeModelId);
    case 'openai':
      return openai(modelId as AIOpenAIModelId);
    case 'gemini':
      return google(modelId as AIGeminiModelId);
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
