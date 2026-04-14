import { createAdminClient } from './supabase/admin.js';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabase = createAdminClient();

export interface AthleteSummaryMetrics {
  lastActivityDate: string | null;
  lastActivitySport: string | null;
  ctl: number;
  atl: number;
  tsb: number;
  injuryRiskLevel: 'low' | 'moderate' | 'high' | 'very_high';
  acwr: number;
  monotony: number;
  weekSessionsDone: number;
  weekSessionsPlanned: number | null;
  redFlags: string[];
}

const CTL_TC = 42;
const ATL_TC = 7;

export async function refreshAthleteSummary(supabase: SupabaseClient, athleteId: string): Promise<AthleteSummaryMetrics> {
  const since = new Date();
  since.setDate(since.getDate() - 90);

  const { data: activities } = await supabase
    .from('activities')
    .select('start_time, sport, metrics')
    .eq('athlete_id', athleteId)
    .gte('start_time', since.toISOString())
    .order('start_time', { ascending: true });

  const rows = activities ?? [];

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dailyTSS = new Array(90).fill(0);

  for (const act of rows) {
    if (!act.metrics) continue;
    const m = act.metrics as Record<string, number>;
    const actDate = new Date(act.start_time);
    const dayIndex = Math.floor((actDate.getTime() - (today.getTime() - 89 * 86400000)) / 86400000);
    if (dayIndex >= 0 && dayIndex < 90) {
      dailyTSS[dayIndex] += m.tss ?? 0;
    }
  }

  let ctl = 0;
  let atl = 0;
  for (let i = 0; i < 90; i++) {
    ctl = ctl + (dailyTSS[i] - ctl) / CTL_TC;
    atl = atl + (dailyTSS[i] - atl) / ATL_TC;
  }
  const tsb = ctl - atl;

  const last7TSS = dailyTSS.slice(-7).reduce((a, b) => a + b, 0);
  const last28TSS = dailyTSS.slice(-28).reduce((a, b) => a + b, 0);
  const chronicWeekly = last28TSS / 4;
  const acwr = chronicWeekly > 0 ? Math.round((last7TSS / chronicWeekly) * 100) / 100 : 0;

  const last7 = dailyTSS.slice(-7);
  const mean7 = last7.reduce((a, b) => a + b, 0) / 7;
  const variance7 = last7.reduce((a, b) => a + (b - mean7) ** 2, 0) / 7;
  const stddev7 = Math.sqrt(variance7);
  const monotony = stddev7 > 0 ? Math.round((mean7 / stddev7) * 100) / 100 : 0;

  let injuryRiskLevel: AthleteSummaryMetrics['injuryRiskLevel'] = 'low';
  if (acwr > 1.5 || monotony > 2.0) injuryRiskLevel = 'very_high';
  else if (acwr > 1.3 || monotony > 1.5) injuryRiskLevel = 'high';
  else if (acwr > 1.1) injuryRiskLevel = 'moderate';

  const lastAct = rows.length > 0 ? rows[rows.length - 1] : null;

  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - mondayOffset);
  const weekSessionsDone = rows.filter(
    (a) => new Date(a.start_time) >= weekStart,
  ).length;

  const redFlags: string[] = [];
  if (lastAct?.metrics) {
    const lm = lastAct.metrics as Record<string, any>;
    if (lm.decoupling && Math.abs(lm.decoupling.decouplingPercent) > 10) {
      redFlags.push(`decoupling ${Math.round(lm.decoupling.decouplingPercent)}%`);
    }
  }
  if (monotony > 2.0) redFlags.push(`monotony ${monotony}`);
  if (acwr > 1.5) redFlags.push(`ACWR ${acwr}`);
  if (tsb < -30) redFlags.push(`TSB ${Math.round(tsb)}`);

  const summary: AthleteSummaryMetrics = {
    lastActivityDate: lastAct?.start_time ?? null,
    lastActivitySport: lastAct?.sport ?? null,
    ctl: Math.round(ctl * 10) / 10,
    atl: Math.round(atl * 10) / 10,
    tsb: Math.round(tsb * 10) / 10,
    injuryRiskLevel,
    acwr,
    monotony,
    weekSessionsDone,
    weekSessionsPlanned: null,
    redFlags,
  };

  await supabase
    .from('athletes')
    .update({ latest_metrics: summary })
    .eq('id', athleteId);

  return summary;
}
