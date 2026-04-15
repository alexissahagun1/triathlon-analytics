import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  await auth.supabase
    .from('athlete_secrets')
    .update({ garmin_tokens: null, garmin_email: null, garmin_last_sync: null })
    .eq('athlete_id', auth.athleteId);

  return NextResponse.json({ disconnected: true });
}
