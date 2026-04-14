import { createClient } from '@/lib/supabase/server.js';

export type PlanFeature =
  | 'basic_metrics' | 'power_hr_zones' | 'best_efforts'
  | 'durability' | 'dfa_alpha1' | 'vlamax' | 'glycogen' | 'cda'
  | 'wbal' | 'lr_balance'
  | 'brick_effect' | 'running_form' | 'busso_ffm' | 'kalman_ffm'
  | 'hrv_ffm' | 'injury_risk_ml' | 'polarized_dist' | 'heat_altitude'
  | 'csv_export' | 'json_export' | 'api_access';

export interface TeamPlan {
  planId: string;
  planName: string;
  features: Record<PlanFeature, boolean>;
  maxNarrativesPerMonth: number | null;
  status: string;
}

export async function getTeamPlan(teamId: string): Promise<TeamPlan> {
  const supabase = await createClient();

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('plan_id, status, plans(name, features, max_narratives_per_month)')
    .eq('team_id', teamId)
    .in('status', ['active', 'trialing'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!sub || !sub.plans) {
    const { data: freePlan } = await supabase
      .from('plans')
      .select('name, features, max_narratives_per_month')
      .eq('id', 'free')
      .single();

    return {
      planId: 'free',
      planName: freePlan?.name ?? 'Free',
      features: (freePlan?.features ?? {}) as Record<PlanFeature, boolean>,
      maxNarrativesPerMonth: freePlan?.max_narratives_per_month ?? 3,
      status: 'active',
    };
  }

  const plan = sub.plans as unknown as {
    name: string;
    features: Record<PlanFeature, boolean>;
    max_narratives_per_month: number | null;
  };

  return {
    planId: sub.plan_id,
    planName: plan.name,
    features: plan.features,
    maxNarrativesPerMonth: plan.max_narratives_per_month,
    status: sub.status,
  };
}

export async function hasFeature(teamId: string, feature: PlanFeature): Promise<boolean> {
  const plan = await getTeamPlan(teamId);
  return plan.features[feature] === true;
}

export async function checkNarrativeQuota(teamId: string): Promise<{ allowed: boolean; used: number; limit: number | null }> {
  const plan = await getTeamPlan(teamId);

  if (plan.maxNarrativesPerMonth === null) {
    return { allowed: true, used: 0, limit: null };
  }

  const supabase = await createClient();
  const month = new Date().toISOString().slice(0, 7);

  const { count } = await supabase
    .from('narrative_usage')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId)
    .eq('month', month);

  const used = count ?? 0;

  return {
    allowed: used < plan.maxNarrativesPerMonth,
    used,
    limit: plan.maxNarrativesPerMonth,
  };
}
