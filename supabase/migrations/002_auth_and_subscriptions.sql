-- ============================================================
-- 002: Auth integration, plans, subscriptions, RLS hardening
-- ============================================================

-- 1. Link athletes to auth users
ALTER TABLE athletes ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_athletes_user ON athletes(user_id) WHERE user_id IS NOT NULL;

-- 2. Add stripe_customer_id to teams
ALTER TABLE teams ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- 3. Plans reference table
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  stripe_price_id TEXT,
  monthly_price_mxn INTEGER NOT NULL DEFAULT 0,
  features JSONB NOT NULL DEFAULT '{}',
  max_narratives_per_month INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) NOT NULL,
  plan_id TEXT REFERENCES plans(id) NOT NULL DEFAULT 'free',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_team ON subscriptions(team_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);

-- 5. Narrative usage tracking (Free tier limit: 3/month)
CREATE TABLE IF NOT EXISTS narrative_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) NOT NULL,
  athlete_id UUID REFERENCES athletes(id) NOT NULL,
  activity_id UUID REFERENCES activities(id),
  month TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_narrative_usage_team_month ON narrative_usage(team_id, month);

-- 6. Seed plans
INSERT INTO plans (id, name, stripe_price_id, monthly_price_mxn, features, max_narratives_per_month) VALUES
  ('free', 'Free', NULL, 0, '{
    "basic_metrics": true,
    "power_hr_zones": true,
    "best_efforts": true,
    "durability": false,
    "dfa_alpha1": false,
    "vlamax": false,
    "glycogen": false,
    "cda": false,
    "wbal": false,
    "lr_balance": false,
    "brick_effect": false,
    "running_form": false,
    "busso_ffm": false,
    "kalman_ffm": false,
    "hrv_ffm": false,
    "injury_risk_ml": false,
    "polarized_dist": false,
    "heat_altitude": false,
    "csv_export": false,
    "json_export": false,
    "api_access": false
  }', 3),
  ('athlete', 'Athlete', NULL, 99, '{
    "basic_metrics": true,
    "power_hr_zones": true,
    "best_efforts": true,
    "durability": true,
    "dfa_alpha1": true,
    "vlamax": true,
    "glycogen": true,
    "cda": true,
    "wbal": true,
    "lr_balance": true,
    "brick_effect": false,
    "running_form": false,
    "busso_ffm": false,
    "kalman_ffm": false,
    "hrv_ffm": false,
    "injury_risk_ml": false,
    "polarized_dist": false,
    "heat_altitude": false,
    "csv_export": false,
    "json_export": false,
    "api_access": false
  }', NULL),
  ('elite', 'Elite', NULL, 199, '{
    "basic_metrics": true,
    "power_hr_zones": true,
    "best_efforts": true,
    "durability": true,
    "dfa_alpha1": true,
    "vlamax": true,
    "glycogen": true,
    "cda": true,
    "wbal": true,
    "lr_balance": true,
    "brick_effect": true,
    "running_form": true,
    "busso_ffm": true,
    "kalman_ffm": true,
    "hrv_ffm": true,
    "injury_risk_ml": true,
    "polarized_dist": true,
    "heat_altitude": true,
    "csv_export": true,
    "json_export": true,
    "api_access": true
  }', NULL)
ON CONFLICT (id) DO NOTHING;

-- 7. Drop old open policies
DROP POLICY IF EXISTS "Open read" ON teams;
DROP POLICY IF EXISTS "Open write" ON teams;
DROP POLICY IF EXISTS "Open read" ON athletes;
DROP POLICY IF EXISTS "Open write" ON athletes;
DROP POLICY IF EXISTS "Open read" ON activities;
DROP POLICY IF EXISTS "Open write" ON activities;
DROP POLICY IF EXISTS "Open read" ON activity_samples;
DROP POLICY IF EXISTS "Open write" ON activity_samples;

-- 8. New RLS policies — team-scoped via authenticated user

-- Teams: members can read their team
CREATE POLICY "team_select" ON teams FOR SELECT TO authenticated
  USING (id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Athletes: team members can read all team athletes
CREATE POLICY "athlete_select" ON athletes FOR SELECT TO authenticated
  USING (team_id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Athletes: users can update their own record
CREATE POLICY "athlete_update_own" ON athletes FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Activities: team members can read all team activities
CREATE POLICY "activity_select" ON activities FOR SELECT TO authenticated
  USING (athlete_id IN (
    SELECT id FROM athletes WHERE team_id IN (
      SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
    )
  ));

-- Activities: athletes can insert for themselves
CREATE POLICY "activity_insert_own" ON activities FOR INSERT TO authenticated
  WITH CHECK (athlete_id IN (
    SELECT id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Activity samples: same scope as activities
CREATE POLICY "samples_select" ON activity_samples FOR SELECT TO authenticated
  USING (activity_id IN (
    SELECT id FROM activities WHERE athlete_id IN (
      SELECT id FROM athletes WHERE team_id IN (
        SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
      )
    )
  ));

CREATE POLICY "samples_insert" ON activity_samples FOR INSERT TO authenticated
  WITH CHECK (activity_id IN (
    SELECT id FROM activities WHERE athlete_id IN (
      SELECT id FROM athletes WHERE user_id = (SELECT auth.uid())
    )
  ));

-- Subscriptions: team members can read
CREATE POLICY "subscription_select" ON subscriptions FOR SELECT TO authenticated
  USING (team_id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Plans: everyone can read
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plans_select" ON plans FOR SELECT TO authenticated USING (true);

-- Narrative usage: team members can read their team's usage
ALTER TABLE narrative_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "narrative_usage_select" ON narrative_usage FOR SELECT TO authenticated
  USING (team_id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Subscriptions RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
