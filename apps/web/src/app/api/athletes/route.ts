import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma.js';

export async function GET() {
  const athletes = await prisma.athlete.findMany({
    include: {
      team: { select: { name: true } },
      _count: { select: { activities: true } },
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(athletes);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, weightKg, ftp, cp, wPrime, maxHR, lthr, restingHR, vo2max, teamId } = body;

    if (!name || !teamId) {
      return NextResponse.json(
        { error: 'name and teamId are required' },
        { status: 400 },
      );
    }

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const athlete = await prisma.athlete.create({
      data: { name, email, weightKg: weightKg ?? 70, ftp, cp, wPrime, maxHR, lthr, restingHR, vo2max, teamId },
    });

    return NextResponse.json(athlete, { status: 201 });
  } catch (err) {
    console.error('Create athlete error:', err);
    return NextResponse.json(
      { error: 'Failed to create athlete', details: String(err) },
      { status: 500 },
    );
  }
}
