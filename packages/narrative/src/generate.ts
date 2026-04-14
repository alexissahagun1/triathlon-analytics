import Anthropic from '@anthropic-ai/sdk';
import type { ActivityMetrics, Sport } from '@triathlon/engine';
import { parseResponse } from './format.js';
import { buildCoachSystemPrompt } from './prompts/coach-system.js';
import { buildSystemPrompt } from './prompts/system.js';
import { buildUserPrompt } from './prompts/user.js';
import type { AnalysisResult, CoachAnalysis, NarrativeAnalysis } from './types.js';

export interface GenerateOptions {
  mode?: 'athlete' | 'coach';
  model?: string;
  language?: 'es' | 'en';
  maxRetries?: number;
}

export async function generateNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  options?: GenerateOptions,
): Promise<AnalysisResult>;
export async function generateNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  options: GenerateOptions & { mode: 'athlete' },
): Promise<NarrativeAnalysis>;
export async function generateNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  options: GenerateOptions & { mode: 'coach' },
): Promise<CoachAnalysis>;
export async function generateNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  options?: GenerateOptions,
): Promise<AnalysisResult> {
  const mode = options?.mode ?? 'athlete';
  const model = options?.model ?? 'claude-sonnet-4-20250514';
  const maxRetries = options?.maxRetries ?? 1;

  const client = new Anthropic();

  const systemPrompt = mode === 'coach'
    ? buildCoachSystemPrompt(activity.sport)
    : buildSystemPrompt(activity.sport);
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
      return parseResponse(text, mode);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) continue;
    }
  }

  throw new Error(`Failed to generate valid ${mode} analysis after retries: ${lastError?.message}`);
}
