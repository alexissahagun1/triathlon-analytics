import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(request: Request) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const url = new URL(request.url);
  const metric = url.searchParams.get('metric') ?? 'tss';
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') ?? '30', 10)));

  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: athletes } = await auth.supabase
    .from('athletes')
    .select('id, name');

  const { data: activities } = await auth.supabase
    .from('activities')
    .select('athlete_id, metrics, duration_secs, distance_km')
    .gte('start_time', since.toISOString());

  const athleteMap = new Map((athletes ?? []).map((a) => [a.id, a.name]));
  const actByAthlete = new Map<string, typeof activities>();

  for (const act of activities ?? []) {
    const list = actByAthlete.get(act.athlete_id) ?? [];
    list.push(act);
    actByAthlete.set(act.athlete_id, list);
  }

  const rankings = (athletes ?? [])
    .map((athlete) => {
      const acts = actByAthlete.get(athlete.id) ?? [];
      let value = 0;

      for (const act of acts) {
        if (metric === 'tss' && act.metrics) {
          const m = act.metrics as Record<string, number>;
          value += m.tss ?? 0;
        } else if (metric === 'duration') {
          value += act.duration_secs;
        } else if (metric === 'distance') {
          value += act.distance_km;
        } else if (metric === 'activities') {
          value += 1;
        }
      }

      return {
        athleteId: athlete.id,
        name: athlete.name,
        metric,
        value: Math.round(value * 10) / 10,
        activityCount: acts.length,
      };
    })
    .sort((a, b) => b.value - a.value);

  return NextResponse.json({ metric, days, rankings });
}
