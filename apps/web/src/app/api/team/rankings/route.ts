import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma.js';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const metric = url.searchParams.get('metric') ?? 'tss';
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') ?? '30', 10)));

  const since = new Date();
  since.setDate(since.getDate() - days);

  const athletes = await prisma.athlete.findMany({
    include: {
      activities: {
        where: { startTime: { gte: since } },
        select: { metrics: true, durationSecs: true, distanceKm: true },
      },
    },
  });

  const rankings = athletes
    .map((athlete) => {
      let value = 0;

      for (const act of athlete.activities) {
        if (metric === 'tss' && act.metrics) {
          const m = JSON.parse(act.metrics);
          value += m.tss ?? 0;
        } else if (metric === 'duration') {
          value += act.durationSecs;
        } else if (metric === 'distance') {
          value += act.distanceKm;
        } else if (metric === 'activities') {
          value += 1;
        }
      }

      return {
        athleteId: athlete.id,
        name: athlete.name,
        metric,
        value: Math.round(value * 10) / 10,
        activityCount: athlete.activities.length,
      };
    })
    .sort((a, b) => b.value - a.value);

  return NextResponse.json({ metric, days, rankings });
}
