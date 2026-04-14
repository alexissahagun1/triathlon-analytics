import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const { data: athlete, error } = await auth.supabase
    .from('athletes')
    .select('*, teams(name)')
    .eq('id', id)
    .single();

  if (error || !athlete) {
    return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
  }

  const { data: activities } = await auth.supabase
    .from('activities')
    .select('id, sport, start_time, duration_secs, distance_km')
    .eq('athlete_id', id)
    .order('start_time', { ascending: false })
    .limit(10);

  return NextResponse.json({ ...athlete, activities: activities ?? [] });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const body = await request.json();

  const allowed = ['name', 'email', 'weight_kg', 'ftp', 'cp', 'w_prime', 'max_hr', 'lthr', 'resting_hr', 'vo2max', 'avatar_url'];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = body[key];
  }

  const { data: athlete, error } = await auth.supabase
    .from('athletes')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!athlete) {
    return NextResponse.json({ error: 'Not found or not authorized' }, { status: 404 });
  }

  return NextResponse.json(athlete);
}
