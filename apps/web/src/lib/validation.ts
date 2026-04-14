import { z } from 'zod';

export const updateAthleteSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  weight_kg: z.number().min(30).max(200).optional(),
  ftp: z.number().int().min(50).max(600).optional(),
  cp: z.number().int().min(50).max(600).optional(),
  w_prime: z.number().int().min(5000).max(40000).optional(),
  max_hr: z.number().int().min(100).max(250).optional(),
  lthr: z.number().int().min(80).max(220).optional(),
  resting_hr: z.number().int().min(25).max(100).optional(),
  vo2max: z.number().min(20).max(100).optional(),
  avatar_url: z.string().url().max(500).optional(),
});

export const checkoutSchema = z.object({
  planId: z.enum(['athlete', 'elite']),
});

export function safeError(err: unknown): string {
  if (err instanceof z.ZodError) {
    return err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
  }
  return 'An unexpected error occurred';
}
