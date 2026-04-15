import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { syncGarminActivities } from '@/lib/garmin/sync';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  // Read encrypted tokens
  const { data: secrets } = await auth.supabase
    .from('athlete_secrets')
    .select('garmin_tokens')
    .eq('athlete_id', auth.athleteId)
    .single();

  if (!secrets?.garmin_tokens) {
    return NextResponse.json({ error: 'Garmin no conectado' }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const sinceDate = body.since_date as string | undefined;

  try {
    const result = await syncGarminActivities(
      auth.supabase,
      auth.athleteId,
      secrets.garmin_tokens,
      sinceDate,
    );

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';

    if (message.includes('expirado') || message.includes('expired')) {
      // Token expired — clear connection
      await auth.supabase
        .from('athlete_secrets')
        .update({ garmin_tokens: null, garmin_email: null })
        .eq('athlete_id', auth.athleteId);

      return NextResponse.json(
        { error: 'La conexion con Garmin ha expirado. Reconecta tu cuenta.', code: 'token_expired' },
        { status: 401 },
      );
    }

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
