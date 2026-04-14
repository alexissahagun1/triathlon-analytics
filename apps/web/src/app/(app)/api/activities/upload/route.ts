import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { parseGCJson, parseFitFile, analyzeActivity } from '@triathlon/engine';
import type { AthleteConfig } from '@triathlon/engine';
import { refreshAthleteSummary } from '@/lib/athlete-summary.js';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Use the authenticated user's athlete profile
    const { data: athlete, error: athleteErr } = await auth.supabase
      .from('athletes')
      .select('*')
      .eq('id', auth.athleteId)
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

    const { data: stored, error: insertErr } = await auth.supabase
      .from('activities')
      .insert({
        athlete_id: auth.athleteId,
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

    await auth.supabase
      .from('activity_samples')
      .insert({
        activity_id: stored!.id,
        samples: activity.samples,
      });

    await refreshAthleteSummary(auth.supabase, auth.athleteId);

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
