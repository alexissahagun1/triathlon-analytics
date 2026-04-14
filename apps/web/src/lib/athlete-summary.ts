import { prisma } from './prisma.js';

/**
 * Shape of the denormalized latestMetrics JSON stored on each Athlete.
 * Updated after every activity upload/sync.
 */
export interface AthleteSummaryMetrics {
  lastActivityDate: string | null;
  lastActivitySport: string | null;
  ctl: number; // chronic training load (fitness) — 42-day exp weighted avg of daily TSS
  atl: number; // acute training load (fatigue)  — 7-day exp weighted avg of daily TSS
  tsb: number; // training stress balance (form)  — CTL - ATL
  injuryRiskLevel: 'low' | 'moderate' | 'high' | 'very_high';
  acwr: number; // acute:chronic workload ratio
  monotony: number;
  weekSessionsDone: number;
  weekSessionsPlanned: number | null; // null = no plan configured
  redFlags: string[];
}

const CTL_TC = 42; // time constant for CTL
const ATL_TC = 7;  // time constant for ATL

/**
 * Recompute an athlete's summary metrics from their activity history
 * and store the result in athlete.latestMetrics.
 */
export async function refreshAthleteSummary(athleteId: string): Promise<AthleteSummaryMetrics> {
  // Fetch last 90 days of activities (enough for CTL calculation)
  const since = new Date();
  since.setDate(since.getDate() - 90);

  const activities = await prisma.activity.findMany({
    where: { athleteId, startTime: { gte: since } },
    orderBy: { startTime: 'asc' },
    select: { startTime: true, sport: true, metrics: true },
  });

  // Build daily TSS array over last 90 days
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dailyTSS = new Array(90).fill(0);

  for (const act of activities) {
    if (!act.metrics) continue;
    const m = JSON.parse(act.metrics);
    const dayIndex = Math.floor((act.startTime.getTime() - (today.getTime() - 89 * 86400000)) / 86400000);
    if (dayIndex >= 0 && dayIndex < 90) {
      dailyTSS[dayIndex] += m.tss ?? 0;
    }
  }

  // Exponentially weighted moving averages
  let ctl = 0;
  let atl = 0;
  for (let i = 0; i < 90; i++) {
    ctl = ctl + (dailyTSS[i] - ctl) / CTL_TC;
    atl = atl + (dailyTSS[i] - atl) / ATL_TC;
  }
  const tsb = ctl - atl;

  // ACWR: acute (7d) / chronic (28d) load ratio
  const last7TSS = dailyTSS.slice(-7).reduce((a, b) => a + b, 0);
  const last28TSS = dailyTSS.slice(-28).reduce((a, b) => a + b, 0);
  const chronicWeekly = last28TSS / 4;
  const acwr = chronicWeekly > 0 ? Math.round((last7TSS / chronicWeekly) * 100) / 100 : 0;

  // Monotony: mean daily TSS / stddev over last 7 days
  const last7 = dailyTSS.slice(-7);
  const mean7 = last7.reduce((a, b) => a + b, 0) / 7;
  const variance7 = last7.reduce((a, b) => a + (b - mean7) ** 2, 0) / 7;
  const stddev7 = Math.sqrt(variance7);
  const monotony = stddev7 > 0 ? Math.round((mean7 / stddev7) * 100) / 100 : 0;

  // Injury risk
  let injuryRiskLevel: AthleteSummaryMetrics['injuryRiskLevel'] = 'low';
  if (acwr > 1.5 || monotony > 2.0) injuryRiskLevel = 'very_high';
  else if (acwr > 1.3 || monotony > 1.5) injuryRiskLevel = 'high';
  else if (acwr > 1.1) injuryRiskLevel = 'moderate';

  // Last activity info
  const lastAct = activities.length > 0 ? activities[activities.length - 1] : null;

  // Week compliance: count activities this week (Mon-Sun)
  const dayOfWeek = now.getDay(); // 0=Sun
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - mondayOffset);

  const weekSessionsDone = activities.filter(
    (a) => a.startTime >= weekStart,
  ).length;

  // Red flags from latest activity metrics
  const redFlags: string[] = [];
  if (lastAct?.metrics) {
    const lm = JSON.parse(lastAct.metrics);
    if (lm.decoupling && Math.abs(lm.decoupling.decouplingPercent) > 10) {
      redFlags.push(`decoupling ${Math.round(lm.decoupling.decouplingPercent)}%`);
    }
  }
  if (monotony > 2.0) redFlags.push(`monotony ${monotony}`);
  if (acwr > 1.5) redFlags.push(`ACWR ${acwr}`);
  if (tsb < -30) redFlags.push(`TSB ${Math.round(tsb)}`);

  const summary: AthleteSummaryMetrics = {
    lastActivityDate: lastAct?.startTime.toISOString() ?? null,
    lastActivitySport: lastAct?.sport ?? null,
    ctl: Math.round(ctl * 10) / 10,
    atl: Math.round(atl * 10) / 10,
    tsb: Math.round(tsb * 10) / 10,
    injuryRiskLevel,
    acwr,
    monotony,
    weekSessionsDone,
    weekSessionsPlanned: null, // TODO: integrate with training plan
    redFlags,
  };

  // Persist denormalized summary on athlete
  await prisma.athlete.update({
    where: { id: athleteId },
    data: { latestMetrics: JSON.stringify(summary) },
  });

  return summary;
}
