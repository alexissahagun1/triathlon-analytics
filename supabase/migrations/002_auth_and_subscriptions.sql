-- ============================================================
-- 002: Plans, subscriptions, narrative usage tracking
-- Depends on: 001_initial_schema, 20260414072624_auth_system
-- NOTE: Auth linking + core RLS handled by auth_system migration.
--       This migration adds subscription/billing infrastructure only.
-- ============================================================

-- 1. Add stripe_customer_id to teams
ALTER TABLE teams ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- 2. Plans reference table
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  stripe_price_id TEXT,
  monthly_price_mxn INTEGER NOT NULL DEFAULT 0,
  features JSONB NOT NULL DEFAULT '{}',
  max_narratives_per_month INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Subscriptions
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

-- 4. Narrative usage tracking (Free tier limit: 3/month)
CREATE TABLE IF NOT EXISTS narrative_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) NOT NULL,
  athlete_id UUID REFERENCES athletes(id) NOT NULL,
  activity_id UUID REFERENCES activities(id),
  month TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_narrative_usage_team_month ON narrative_usage(team_id, month);

-- 5. Seed plans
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

-- 6. RLS for new tables (using helper functions from auth_system migration)

ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plans_select" ON plans FOR SELECT TO authenticated USING (true);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscription_select" ON subscriptions FOR SELECT TO authenticated
  USING (team_id = (SELECT public.get_my_team_id()));

ALTER TABLE narrative_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "narrative_usage_select" ON narrative_usage FOR SELECT TO authenticated
  USING (team_id = (SELECT public.get_my_team_id()));
