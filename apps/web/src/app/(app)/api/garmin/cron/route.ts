import { NextResponse } from 'next/server';
import { createAdmin } from '@/lib/supabase/admin';
import { syncGarminActivities } from '@/lib/garmin/sync';

const MAX_ATHLETES_PER_CRON = 20;
const STAGGER_MS = 10_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(request: Request) {
  // Verify Vercel Cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdmin();

  // Get athletes with Garmin connected, least recently synced first
  const { data: athletes, error } = await admin
    .from('athlete_secrets')
    .select('athlete_id, garmin_tokens')
    .not('garmin_tokens', 'is', null)
    .order('garmin_last_sync', { ascending: true, nullsFirst: true })
    .limit(MAX_ATHLETES_PER_CRON);

  if (error || !athletes?.length) {
    return NextResponse.json({ processed: 0, synced: 0, errors: 0 });
  }

  let totalSynced = 0;
  let totalErrors = 0;

  for (let i = 0; i < athletes.length; i++) {
    const { athlete_id, garmin_tokens } = athletes[i];

    if (i > 0) await sleep(STAGGER_MS);

    try {
      const result = await syncGarminActivities(admin, athlete_id, garmin_tokens);
      totalSynced += result.synced;
    } catch (err) {
      totalErrors++;
      console.error(`Cron sync failed for athlete ${athlete_id}:`, err);

      // If token expired, clear connection
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('expirado') || msg.includes('expired')) {
        await admin
          .from('athlete_secrets')
          .update({ garmin_tokens: null, garmin_email: null })
          .eq('athlete_id', athlete_id);
      }

      // If rate limited, stop processing
      if (msg.includes('rate') || msg.includes('Rate')) {
        console.warn('Rate limited by Garmin — stopping cron');
        break;
      }
    }
  }

  return NextResponse.json({
    processed: athletes.length,
    synced: totalSynced,
    errors: totalErrors,
  });
}
