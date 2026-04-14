import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)));
  const offset = (page - 1) * limit;

  const [activitiesResult, countResult] = await Promise.all([
    auth.supabase
      .from('activities')
      .select('id, sport, start_time, duration_secs, distance_km, source_filename, device_name')
      .eq('athlete_id', id)
      .order('start_time', { ascending: false })
      .range(offset, offset + limit - 1),
    auth.supabase
      .from('activities')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', id),
  ]);

  const activities = activitiesResult.data ?? [];
  const total = countResult.count ?? 0;

  return NextResponse.json({
    activities,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
