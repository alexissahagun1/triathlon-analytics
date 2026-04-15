import JSZip from 'jszip';
import { parseFitFile, analyzeActivity } from '@triathlon/engine';
import type { AthleteConfig } from '@triathlon/engine';
import { createAdmin } from '@/lib/supabase/admin';
import { refreshAthleteSummary } from '@/lib/athlete-summary';
import { encryptTokens, decryptTokens } from './crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

const BACKEND_URL = process.env.BACKEND_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://127.0.0.1:8000');
const SERVICE_SECRET = process.env.GARMIN_SERVICE_SECRET || '';

interface GarminSyncActivity {
  garmin_id: string;
  sport: string;
  start_time: string;
  storage_path: string;
}

interface GarminSyncResponse {
  activities: GarminSyncActivity[];
  new_tokens: string | null;
  has_more: boolean;
}

interface SyncResult {
  synced: number;
  activities: { id: string; sport: string; startTime: string }[];
  hasMore: boolean;
}

/**
 * Call the Python backend to sync activities from Garmin.
 * Downloads FIT files from Supabase Storage, parses them, stores in DB.
 */
export async function syncGarminActivities(
  supabase: SupabaseClient,
  athleteId: string,
  encryptedTokens: string,
  sinceDate?: string,
): Promise<SyncResult> {
  const admin = createAdmin();

  // Decrypt tokens for the Python service
  const tokens = decryptTokens(encryptedTokens);

  // Get known garmin IDs to avoid re-syncing
  const { data: existingActivities } = await supabase
    .from('activities')
    .select('garmin_activity_id')
    .eq('athlete_id', athleteId)
    .not('garmin_activity_id', 'is', null);

  const knownIds = (existingActivities ?? [])
    .map((a: { garmin_activity_id: string | null }) => a.garmin_activity_id)
    .filter(Boolean) as string[];

  // Call Python sync endpoint
  const syncRes = await fetch(`${BACKEND_URL}/server/garmin/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': SERVICE_SECRET,
    },
    body: JSON.stringify({
      tokens,
      since_date: sinceDate,
      known_ids: knownIds,
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabase_key: process.env.SUPABASE_SERVICE_ROLE_KEY,
      athlete_id: athleteId,
    }),
  });

  if (!syncRes.ok) {
    const err = await syncRes.json().catch(() => ({ error: 'Sync failed' }));
    const parsed = typeof err.detail === 'string' ? JSON.parse(err.detail) : err;
    throw new Error(parsed.error || 'Sync failed');
  }

  const syncData: GarminSyncResponse = await syncRes.json();

  // Get athlete config for analysis
  const { data: athlete } = await supabase
    .from('athletes')
    .select('name, weight_kg, ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max')
    .eq('id', athleteId)
    .single();

  const config: AthleteConfig = {
    weightKg: athlete?.weight_kg ?? 70,
    ftp: athlete?.ftp ?? undefined,
    cp: athlete?.cp ?? undefined,
    wPrime: athlete?.w_prime ?? undefined,
    maxHR: athlete?.max_hr ?? undefined,
    lthr: athlete?.lthr ?? undefined,
    restingHR: athlete?.resting_hr ?? undefined,
    vo2max: athlete?.vo2max ?? undefined,
  };

  const results: { id: string; sport: string; startTime: string }[] = [];

  // Process each activity: download FIT from Storage → parse → store → delete temp
  for (const act of syncData.activities) {
    try {
      // Download ZIP from Supabase Storage
      const { data: zipData, error: dlError } = await admin.storage
        .from('garmin-fit')
        .download(act.storage_path);

      if (dlError || !zipData) {
        console.error(`Failed to download ${act.storage_path}:`, dlError);
        continue;
      }

      // Unzip and extract .FIT file
      const zipBuffer = await zipData.arrayBuffer();
      const zip = await JSZip.loadAsync(zipBuffer);
      const fitFileName = Object.keys(zip.files).find((f) => f.toLowerCase().endsWith('.fit'));

      if (!fitFileName) {
        console.error(`No .fit file in ZIP for activity ${act.garmin_id}`);
        continue;
      }

      const fitBuffer = await zip.files[fitFileName].async('arraybuffer');

      // Parse FIT file
      const activity = await parseFitFile(fitBuffer);
      activity.athlete = athlete?.name ?? 'Unknown';
      activity.weightKg = config.weightKg;

      // Analyze
      const metrics = analyzeActivity(activity, config);

      // Store activity
      const { data: stored, error: insertErr } = await supabase
        .from('activities')
        .insert({
          athlete_id: athleteId,
          garmin_activity_id: act.garmin_id,
          sport: act.sport,
          start_time: act.start_time || activity.startTime?.toISOString(),
          duration_secs: metrics.durationSecs,
          distance_km: metrics.distanceKm,
          source_filename: `garmin_${act.garmin_id}.fit`,
          metrics,
        })
        .select('id, sport, start_time')
        .single();

      if (insertErr) {
        // Likely duplicate — skip
        console.error(`Insert failed for ${act.garmin_id}:`, insertErr.message);
        continue;
      }

      // Store samples
      if (activity.samples?.length) {
        await supabase.from('activity_samples').insert({
          activity_id: stored!.id,
          samples: activity.samples,
        });
      }

      results.push({
        id: stored!.id,
        sport: stored!.sport,
        startTime: stored!.start_time,
      });

      // Delete temp ZIP from Storage
      await admin.storage.from('garmin-fit').remove([act.storage_path]);
    } catch (err) {
      console.error(`Failed to process activity ${act.garmin_id}:`, err);
      continue;
    }
  }

  // Update tokens if refreshed
  if (syncData.new_tokens) {
    const newEncrypted = encryptTokens(syncData.new_tokens);
    await supabase
      .from('athlete_secrets')
      .update({ garmin_tokens: newEncrypted, garmin_last_sync: new Date().toISOString() })
      .eq('athlete_id', athleteId);
  } else {
    await supabase
      .from('athlete_secrets')
      .update({ garmin_last_sync: new Date().toISOString() })
      .eq('athlete_id', athleteId);
  }

  // Refresh summary
  if (results.length > 0) {
    await refreshAthleteSummary(supabase, athleteId);
  }

  return {
    synced: results.length,
    activities: results,
    hasMore: syncData.has_more,
  };
}
