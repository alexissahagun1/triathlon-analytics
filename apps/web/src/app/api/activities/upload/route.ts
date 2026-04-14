import { NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase.js';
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

    const { data: athlete, error: athleteErr } = await supabase
      .from('athletes')
      .select('*')
      .eq('id', athleteId)
      .single();

    if (athleteErr || !athlete) {
      return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
    }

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

    activity.athlete = athlete.name;
    activity.weightKg = athlete.weight_kg;

    const config: AthleteConfig = {
      weightKg: athlete.weight_kg,
      ftp: athlete.ftp ?? undefined,
      cp: athlete.cp ?? undefined,
      wPrime: athlete.w_prime ?? undefined,
      maxHR: athlete.max_hr ?? undefined,
      lthr: athlete.lthr ?? undefined,
      restingHR: athlete.resting_hr ?? undefined,
      vo2max: athlete.vo2max ?? undefined,
    };

    const metrics = analyzeActivity(activity, config);

    // Insert activity
    const { data: stored, error: insertErr } = await supabase
      .from('activities')
      .insert({
        athlete_id: athleteId,
        sport: activity.sport,
        start_time: activity.startTime.toISOString(),
        duration_secs: metrics.durationSecs,
        distance_km: metrics.distanceKm,
        source_filename: activity.sourceFilename ?? file.name,
        device_name: activity.deviceName,
        metrics,
      })
      .select('id, sport, start_time')
      .single();

    if (insertErr) throw insertErr;

    // Store samples separately
    await supabase
      .from('activity_samples')
      .insert({
        activity_id: stored!.id,
        samples: activity.samples,
      });

    // Refresh denormalized summary
    await refreshAthleteSummary(athleteId);

    return NextResponse.json({
      id: stored!.id,
      sport: stored!.sport,
      startTime: stored!.start_time,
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
