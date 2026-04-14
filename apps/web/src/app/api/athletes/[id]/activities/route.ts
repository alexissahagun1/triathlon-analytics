import { NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma.js';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)));
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    prisma.activity.findMany({
      where: { athleteId: id },
      orderBy: { startTime: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        sport: true,
        startTime: true,
        durationSecs: true,
        distanceKm: true,
        sourceFilename: true,
        deviceName: true,
      },
    }),
    prisma.activity.count({ where: { athleteId: id } }),
  ]);

  return NextResponse.json({
    activities,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
