import { NextResponse } from 'next/server';
import { createServer } from './server';
import type { SupabaseClient, User } from '@supabase/supabase-js';

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
  athleteId: string;
}

/**
 * Extracts authenticated user + athlete from the current request context.
 * Returns AuthContext or a NextResponse with 401.
 */
export async function getAuthContext(): Promise<AuthContext | NextResponse> {
  const supabase = await createServer();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id')
    .eq('auth_id', user.id)
    .single();

  if (!athlete) {
    return NextResponse.json({ error: 'Athlete profile not found' }, { status: 401 });
  }

  return { supabase, user, athleteId: athlete.id };
}

/** Type guard: true if the result is an error response */
export function isAuthError(result: AuthContext | NextResponse): result is NextResponse {
  return result instanceof NextResponse;
}

/**
 * CSRF check: validates Origin header for mutating requests.
 * Call at the top of POST/PATCH/DELETE Route Handlers.
 */
export function checkCsrf(request: Request): NextResponse | null {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);

  // Allow same-origin requests and requests with no origin (e.g., server-side)
  if (!origin || origin === url.origin) return null;

  // In development, allow localhost variants
  if (process.env.NODE_ENV === 'development') {
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) return null;
  }

  return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
}
