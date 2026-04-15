import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { encryptTokens } from '@/lib/garmin/crypto';

const BACKEND_URL = process.env.BACKEND_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://127.0.0.1:8000');
const SERVICE_SECRET = process.env.GARMIN_SERVICE_SECRET || '';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const body = await request.json();
  const { email, password, mfa_code } = body;

  if (!email || !password) {
    return NextResponse.json({ error: 'Email y password requeridos' }, { status: 400 });
  }

  // Call Python login service
  const loginRes = await fetch(`${BACKEND_URL}/server/garmin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': SERVICE_SECRET,
    },
    body: JSON.stringify({ email, password, mfa_code }),
  });

  if (!loginRes.ok) {
    const err = await loginRes.json().catch(() => ({ detail: '{}' }));
    const parsed = typeof err.detail === 'string' ? JSON.parse(err.detail) : err;
    return NextResponse.json(
      { error: parsed.error || 'Error de conexion', code: parsed.code || 'unknown' },
      { status: loginRes.status },
    );
  }

  const data = await loginRes.json();

  // MFA required
  if (data.mfa_required) {
    return NextResponse.json({ mfa_required: true });
  }

  // Success — encrypt and store tokens
  const encrypted = encryptTokens(data.tokens);

  const { error: upsertErr } = await auth.supabase
    .from('athlete_secrets')
    .upsert({
      athlete_id: auth.athleteId,
      garmin_tokens: encrypted,
      garmin_email: email,
      garmin_last_sync: null,
    }, { onConflict: 'athlete_id' });

  if (upsertErr) {
    return NextResponse.json({ error: 'Error al guardar tokens' }, { status: 500 });
  }

  return NextResponse.json({
    connected: true,
    garmin_name: data.athlete_name,
  });
}
