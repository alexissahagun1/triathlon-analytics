import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma.js';
import { parseGCJson, parseFitFile, analyzeActivity } from '@triathlon/engine';
import type { AthleteConfig } from '@triathlon/engine';
import { refreshAthleteSummary } from '../../../../lib/athlete-summary.js';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const athleteId = formData.get('athleteId') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (!athleteId) {
      return NextResponse.json({ error: 'No athleteId provided' }, { status: 400 });
    }

    const athlete = await prisma.athlete.findUnique({ where: { id: athleteId } });
    if (!athlete) {
      return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
    }

    // Parse the file based on extension
    const filename = file.name.toLowerCase();
    let activity;

    if (filename.endsWith('.fit')) {
      const buffer = await file.arrayBuffer();
      activity = await parseFitFile(buffer);
    } else if (filename.endsWith('.json')) {
      const text = await file.text();
      const json = JSON.parse(text);
      activity = parseGCJson(json);
    } else {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload .fit or .json files.' },
        { status: 400 },
      );
    }

    // Override athlete name/weight from DB
    activity.athlete = athlete.name;
    activity.weightKg = athlete.weightKg;

    // Build athlete config for analysis
    const config: AthleteConfig = {
      weightKg: athlete.weightKg,
      ftp: athlete.ftp ?? undefined,
      cp: athlete.cp ?? undefined,
      wPrime: athlete.wPrime ?? undefined,
      maxHR: athlete.maxHR ?? undefined,
      lthr: athlete.lthr ?? undefined,
      restingHR: athlete.restingHR ?? undefined,
      vo2max: athlete.vo2max ?? undefined,
    };

    const metrics = analyzeActivity(activity, config);

    // Store in DB — samples and metrics as JSON strings
    const stored = await prisma.activity.create({
      data: {
        athleteId,
        sport: activity.sport,
        startTime: activity.startTime,
        durationSecs: metrics.durationSecs,
        distanceKm: metrics.distanceKm,
        sourceFilename: activity.sourceFilename ?? file.name,
        deviceName: activity.deviceName,
        metrics: JSON.stringify(metrics),
        samples: JSON.stringify(activity.samples),
      },
    });

    // Refresh denormalized summary (CTL/ATL/TSB, red flags, etc.)
    await refreshAthleteSummary(athleteId);

    return NextResponse.json({
      id: stored.id,
      sport: stored.sport,
      startTime: stored.startTime,
      durationSecs: metrics.durationSecs,
      distanceKm: metrics.distanceKm,
      tss: metrics.tss,
      normalizedPower: metrics.normalizedPower,
      avgHR: metrics.avgHR,
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json(
      { error: 'Failed to process file', details: String(err) },
      { status: 500 },
    );
  }
}
