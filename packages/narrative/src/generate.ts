import Anthropic from '@anthropic-ai/sdk';
import type { ActivityMetrics, Sport } from '@triathlon/engine';
import { parseNarrativeResponse } from './format.js';
import { buildSystemPrompt } from './prompts/system.js';
import { buildUserPrompt } from './prompts/user.js';
import type { NarrativeAnalysis } from './types.js';

export interface GenerateOptions {
  model?: string;
  language?: 'es' | 'en';
  maxRetries?: number;
}

export async function generateNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  options?: GenerateOptions,
): Promise<NarrativeAnalysis> {
  const model = options?.model ?? 'claude-sonnet-4-20250514';
  const maxRetries = options?.maxRetries ?? 1;

  const client = new Anthropic();

  const systemPrompt = buildSystemPrompt(activity.sport);
  const userPrompt = buildUserPrompt(metrics, activity);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await client.messages.create({
      model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    try {
      return parseNarrativeResponse(text);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) continue;
    }
  }

  throw new Error(`Failed to generate valid narrative after retries: ${lastError?.message}`);
}
