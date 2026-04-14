import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET() {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { data: athletes, error } = await auth.supabase
    .from('athletes')
    .select('id, name, email, avatar_url, ftp, weight_kg, latest_metrics, is_coach')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const overview = (athletes ?? []).map((a) => {
    const metrics = a.latest_metrics as Record<string, any> | null;
    return {
      id: a.id,
      name: a.name,
      email: a.email,
      avatar: a.avatar_url,
      ftp: a.ftp,
      weightKg: a.weight_kg,
      isCoach: a.is_coach,
      lastActivityDate: metrics?.lastActivityDate ?? null,
      lastActivitySport: metrics?.lastActivitySport ?? null,
      ctl: metrics?.ctl ?? 0,
      atl: metrics?.atl ?? 0,
      tsb: metrics?.tsb ?? 0,
      injuryRiskLevel: metrics?.injuryRiskLevel ?? 'low',
      acwr: metrics?.acwr ?? 0,
      monotony: metrics?.monotony ?? 0,
      weekSessionsDone: metrics?.weekSessionsDone ?? 0,
      weekSessionsPlanned: metrics?.weekSessionsPlanned ?? null,
      redFlags: metrics?.redFlags ?? [],
    };
  });

  return NextResponse.json({ athletes: overview, count: overview.length });
}
