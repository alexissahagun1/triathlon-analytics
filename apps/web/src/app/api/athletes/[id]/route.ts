import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma.js';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const athlete = await prisma.athlete.findUnique({
    where: { id },
    include: {
      team: { select: { name: true } },
      activities: {
        orderBy: { startTime: 'desc' },
        take: 10,
        select: {
          id: true,
          sport: true,
          startTime: true,
          durationSecs: true,
          distanceKm: true,
        },
      },
    },
  });

  if (!athlete) {
    return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
  }

  return NextResponse.json(athlete);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const body = await request.json();
  const allowed = ['name', 'email', 'weightKg', 'ftp', 'cp', 'wPrime', 'maxHR', 'lthr', 'restingHR', 'vo2max'];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = body[key];
  }

  const athlete = await prisma.athlete.update({ where: { id }, data });
  return NextResponse.json(athlete);
}
