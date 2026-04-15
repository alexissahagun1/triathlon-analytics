-- Fix: garmin_tokens is jsonb but we store encrypted strings — change to text
ALTER TABLE athlete_secrets ALTER COLUMN garmin_tokens TYPE text USING garmin_tokens::text;

-- Track Garmin connection metadata
ALTER TABLE athlete_secrets ADD COLUMN IF NOT EXISTS garmin_email text;
ALTER TABLE athlete_secrets ADD COLUMN IF NOT EXISTS garmin_last_sync timestamptz;

-- Dedup: track which activities came from Garmin
ALTER TABLE activities ADD COLUMN IF NOT EXISTS garmin_activity_id text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_activities_garmin_id
  ON activities(garmin_activity_id)
  WHERE garmin_activity_id IS NOT NULL;

-- INSERT policy on athlete_secrets (safe if already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'athlete_secrets' AND policyname = 'secrets_insert'
  ) THEN
    CREATE POLICY "secrets_insert" ON athlete_secrets FOR INSERT TO authenticated
      WITH CHECK (athlete_id = (SELECT public.get_my_athlete_id()));
  END IF;
END
$$;
