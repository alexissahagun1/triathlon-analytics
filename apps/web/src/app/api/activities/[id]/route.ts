import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma.js';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const activity = await prisma.activity.findUnique({
    where: { id },
    include: { athlete: { select: { name: true, weightKg: true, ftp: true } } },
  });

  if (!activity) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  return NextResponse.json({
    ...activity,
    metrics: activity.metrics ? JSON.parse(activity.metrics) : null,
    samples: activity.samples ? JSON.parse(activity.samples) : null,
  });
}
