import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma.js';

export async function GET() {
  const athletes = await prisma.athlete.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      ftp: true,
      weightKg: true,
      latestMetrics: true,
    },
    orderBy: { name: 'asc' },
  });

  const overview = athletes.map((a) => {
    const metrics = a.latestMetrics ? JSON.parse(a.latestMetrics) : null;
    return {
      id: a.id,
      name: a.name,
      email: a.email,
      avatar: null, // TODO: avatar/photo URL
      ftp: a.ftp,
      weightKg: a.weightKg,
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
