-- ============================================================
-- Migration: Auth System
-- Adds auth_id to athletes, creates RLS policies, triggers
-- ============================================================

-- 1. Schema changes
-- -----------------

-- Make team_id nullable (athletes start teamless)
ALTER TABLE athletes ALTER COLUMN team_id DROP NOT NULL;

-- Add auth user link
ALTER TABLE athletes ADD COLUMN auth_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX athletes_auth_id_idx ON athletes (auth_id);

-- Cache email confirmation status (avoids auth.users lookup in app)
ALTER TABLE athletes ADD COLUMN email_confirmed_at timestamptz;

-- Move sensitive garmin_tokens to separate table (RLS can't filter columns)
CREATE TABLE athlete_secrets (
  athlete_id uuid PRIMARY KEY REFERENCES athletes(id) ON DELETE CASCADE,
  garmin_tokens jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Migrate existing garmin_tokens data
INSERT INTO athlete_secrets (athlete_id, garmin_tokens)
SELECT id, garmin_tokens FROM athletes WHERE garmin_tokens IS NOT NULL;

-- Drop old columns
ALTER TABLE athletes DROP COLUMN garmin_tokens;
ALTER TABLE athletes DROP COLUMN garmin_connected;

-- Enable RLS on new table
ALTER TABLE athlete_secrets ENABLE ROW LEVEL SECURITY;

-- Index for activity_samples FK (missing, needed for RLS joins)
CREATE INDEX IF NOT EXISTS idx_activity_samples_activity ON activity_samples(activity_id);

-- 2. Helper functions (SECURITY DEFINER, optimized with SELECT wrapper)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_athlete_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT id FROM public.athletes WHERE auth_id = (SELECT auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.get_my_team_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT team_id FROM public.athletes WHERE auth_id = (SELECT auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.is_coach_of(p_team_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.athletes
    WHERE auth_id = (SELECT auth.uid())
      AND team_id = p_team_id
      AND is_coach = true
  )
$$;

CREATE OR REPLACE FUNCTION public.is_email_confirmed()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (email_confirmed_at IS NOT NULL)
  FROM public.athletes
  WHERE auth_id = (SELECT auth.uid())
$$;

-- 3. Triggers
-- -----------

-- Auto-create athlete on signup (ON CONFLICT links existing seed athletes)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.athletes (auth_id, name, email, email_confirmed_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.email_confirmed_at
  )
  ON CONFLICT (email) DO UPDATE SET
    auth_id = EXCLUDED.auth_id,
    email_confirmed_at = EXCLUDED.email_confirmed_at,
    updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sync email confirmation when user confirms
CREATE OR REPLACE FUNCTION public.handle_user_updated()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email_confirmed_at IS DISTINCT FROM OLD.email_confirmed_at THEN
    UPDATE public.athletes
    SET email_confirmed_at = NEW.email_confirmed_at, updated_at = now()
    WHERE auth_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_updated();

-- 4. Drop old open policies
-- -------------------------

DROP POLICY IF EXISTS "Open read" ON teams;
DROP POLICY IF EXISTS "Open read" ON athletes;
DROP POLICY IF EXISTS "Open read" ON activities;
DROP POLICY IF EXISTS "Open read" ON activity_samples;
DROP POLICY IF EXISTS "Open write" ON teams;
DROP POLICY IF EXISTS "Open write" ON athletes;
DROP POLICY IF EXISTS "Open write" ON activities;
DROP POLICY IF EXISTS "Open write" ON activity_samples;

-- 5. New RLS policies
-- -------------------

-- teams
CREATE POLICY "team_select" ON teams FOR SELECT TO authenticated
  USING (id = (SELECT public.get_my_team_id()));

CREATE POLICY "team_insert" ON teams FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_email_confirmed()));

CREATE POLICY "team_update" ON teams FOR UPDATE TO authenticated
  USING ((SELECT public.is_coach_of(id)));

-- athletes
CREATE POLICY "athlete_select" ON athletes FOR SELECT TO authenticated
  USING (
    auth_id = (SELECT auth.uid())
    OR (team_id IS NOT NULL AND team_id = (SELECT public.get_my_team_id()))
  );

CREATE POLICY "athlete_update" ON athletes FOR UPDATE TO authenticated
  USING (auth_id = (SELECT auth.uid()))
  WITH CHECK (auth_id = (SELECT auth.uid()));

-- activities
CREATE POLICY "activity_select" ON activities FOR SELECT TO authenticated
  USING (
    athlete_id = (SELECT public.get_my_athlete_id())
    OR athlete_id IN (
      SELECT id FROM public.athletes
      WHERE team_id IS NOT NULL AND team_id = (SELECT public.get_my_team_id())
    )
  );

CREATE POLICY "activity_insert" ON activities FOR INSERT TO authenticated
  WITH CHECK (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "activity_update" ON activities FOR UPDATE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "activity_delete" ON activities FOR DELETE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

-- activity_samples (uses recursive RLS through activities)
CREATE POLICY "samples_select" ON activity_samples FOR SELECT TO authenticated
  USING (activity_id IN (SELECT id FROM public.activities));

CREATE POLICY "samples_insert" ON activity_samples FOR INSERT TO authenticated
  WITH CHECK (
    activity_id IN (
      SELECT id FROM public.activities
      WHERE athlete_id = (SELECT public.get_my_athlete_id())
    )
  );

CREATE POLICY "samples_delete" ON activity_samples FOR DELETE TO authenticated
  USING (
    activity_id IN (
      SELECT id FROM public.activities
      WHERE athlete_id = (SELECT public.get_my_athlete_id())
    )
  );

-- athlete_secrets
CREATE POLICY "secrets_select" ON athlete_secrets FOR SELECT TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "secrets_update" ON athlete_secrets FOR UPDATE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "secrets_insert" ON athlete_secrets FOR INSERT TO authenticated
  WITH CHECK (athlete_id = (SELECT public.get_my_athlete_id()));
