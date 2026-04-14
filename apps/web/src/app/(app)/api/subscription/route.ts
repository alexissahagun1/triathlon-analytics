import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth.js';
import { getTeamPlan, checkNarrativeQuota } from '@/lib/feature-gate.js';

export async function GET() {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  // Get team_id from athlete
  const { data: athlete } = await auth.supabase
    .from('athletes')
    .select('team_id')
    .eq('id', auth.athleteId)
    .single();

  if (!athlete?.team_id) {
    return NextResponse.json({
      plan: { id: 'free', name: 'Free', status: 'active', features: {} },
      narrativeQuota: { allowed: true, used: 0, limit: 3 },
    });
  }

  const [plan, quota] = await Promise.all([
    getTeamPlan(athlete.team_id),
    checkNarrativeQuota(athlete.team_id),
  ]);

  return NextResponse.json({
    plan: {
      id: plan.planId,
      name: plan.planName,
      status: plan.status,
      features: plan.features,
    },
    narrativeQuota: quota,
  });
}
