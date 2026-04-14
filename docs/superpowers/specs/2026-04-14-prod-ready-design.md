# TibuAI Production-Ready Integration — Design Spec

**Date:** 2026-04-14
**Status:** Approved
**Scope:** Connect all existing pieces, add auth integration, subscriptions, feature gating, and production hardening.

---

## Context

TibuAI has a functional engine (16 physiological models), narrative package (Claude API), landing page with 3 pricing tiers, and UI components for activity/athlete/team views. However, nothing is connected end-to-end: no auth, no payments, no feature gating, no RLS, and API routes are completely open. A separate agent is implementing Supabase Auth on `main`.

## Pricing Tiers (Source of Truth)

| Tier | Price | Features |
|------|-------|----------|
| **Free** | $0 MXN forever | Basic analysis (NP, IF, TSS, VI), 3 Smart Insights/month |
| **Athlete** | $99 MXN/month | + Unlimited insights, Durability Index, DFA α1/VLamax, Glycogen + CdA |
| **Elite** | $199 MXN/month | + All 16 models, Brick Effect, CSV/JSON export, API access, priority support |

## Architecture Decisions

### AD1: Next.js 16 Proxy (not middleware)
- **Decision:** Use `proxy.ts` at `apps/web/src/proxy.ts`
- **Why:** Next.js 16 renamed middleware to proxy. AGENTS.md confirms breaking changes.
- **Pattern:** Optimistic auth check (read session cookie), redirect unauthenticated users. NO database queries in proxy.

### AD2: Supabase Auth + @supabase/ssr
- **Decision:** Install `@supabase/ssr`, create browser + server clients
- **Why:** Current setup uses `SERVICE_ROLE_KEY` everywhere, bypassing RLS. Official Supabase recommendation for Next.js.
- **Browser client:** `createBrowserClient(url, anonKey)` — for client components
- **Server client:** `createServerClient(url, anonKey, { cookies })` — for server components + API routes
- **Admin client:** `createClient(url, serviceRoleKey)` — server-only, for webhook handlers and admin ops

### AD3: Stripe Checkout (Hosted)
- **Decision:** Stripe Checkout hosted pages, not embedded Elements
- **Why:** PCI compliance free, handles 3DS/SCA, supports MXN natively, less code
- **Package:** `stripe` npm directly, no wrappers

### AD4: RLS with (select auth.uid()) pattern
- **Decision:** Replace open policies with team-based RLS using cached auth.uid()
- **Why:** Supabase best practice for performance. Direct `auth.uid()` is called per row; `(select auth.uid())` is cached per query.

### AD5: Feature Gating via JSONB Plans
- **Decision:** Store plan features as JSONB, enforce server-side with `hasFeature()` helper
- **Why:** Flexible, no schema changes when adding features. Never trust client-only gating.

---

## Database Changes (New Migration)

### New Tables

```sql
-- Subscription plans (reference table)
CREATE TABLE plans (
  id TEXT PRIMARY KEY,              -- 'free', 'athlete', 'elite'
  name TEXT NOT NULL,
  stripe_price_id TEXT,             -- null for free
  monthly_price_mxn INTEGER NOT NULL DEFAULT 0,
  features JSONB NOT NULL DEFAULT '{}',
  max_narratives_per_month INTEGER, -- null = unlimited
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Team subscriptions
CREATE TABLE subscriptions (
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

-- Narrative usage tracking (for Free tier limit)
CREATE TABLE narrative_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) NOT NULL,
  athlete_id UUID REFERENCES athletes(id) NOT NULL,
  activity_id UUID REFERENCES activities(id),
  month TEXT NOT NULL,             -- '2026-04'
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_narrative_usage_team_month ON narrative_usage(team_id, month);
```

### Schema Modifications

```sql
-- Link athletes to auth users
ALTER TABLE athletes ADD COLUMN user_id UUID REFERENCES auth.users(id);
CREATE UNIQUE INDEX idx_athletes_user ON athletes(user_id);

-- Link teams to Stripe
ALTER TABLE teams ADD COLUMN stripe_customer_id TEXT;
```

### RLS Policies (Replace Open Ones)

```sql
-- Teams: members can read their team
CREATE POLICY "team_read" ON teams FOR SELECT TO authenticated
  USING (id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Athletes: team members can read all team athletes
CREATE POLICY "athlete_read" ON athletes FOR SELECT TO authenticated
  USING (team_id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Athletes: users can update their own record
CREATE POLICY "athlete_update_own" ON athletes FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Activities: team members can read
CREATE POLICY "activity_read" ON activities FOR SELECT TO authenticated
  USING (athlete_id IN (
    SELECT id FROM athletes WHERE team_id IN (
      SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
    )
  ));

-- Activities: athletes can insert their own
CREATE POLICY "activity_insert_own" ON activities FOR INSERT TO authenticated
  WITH CHECK (athlete_id IN (
    SELECT id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));

-- Subscriptions: team members can read
CREATE POLICY "subscription_read" ON subscriptions FOR SELECT TO authenticated
  USING (team_id IN (
    SELECT team_id FROM athletes WHERE user_id = (SELECT auth.uid())
  ));
```

---

## API Routes

### New Routes

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/stripe/checkout` | Create Stripe Checkout session |
| POST | `/api/stripe/portal` | Create Stripe Customer Portal session |
| POST | `/api/webhooks/stripe` | Stripe webhook handler (no auth) |
| GET | `/api/subscription` | Get current team subscription + plan |

### Modified Routes (Add Auth)

All existing `(app)/api/*` routes gain:
1. `verifySession()` call at top
2. Team-scoped data access via authenticated user's team_id
3. Feature gating check where applicable (e.g., narrative generation)
4. Input validation with zod schemas
5. Sanitized error responses (no stack traces)

---

## Supabase Client Architecture

```
apps/web/src/lib/
  supabase/
    browser.ts     — createBrowserClient() for client components
    server.ts      — createServerClient() for server components + API routes
    admin.ts       — createClient() with service role key (webhooks only)
    types.ts       — Generated Database types
```

---

## Feature Gating Map

| Feature | Free | Athlete | Elite |
|---------|------|---------|-------|
| Basic metrics (NP, IF, TSS, VI) | Y | Y | Y |
| Power/HR zones | Y | Y | Y |
| Best efforts / MMP | Y | Y | Y |
| Narrative insights | 3/month | Unlimited | Unlimited |
| Durability Index | N | Y | Y |
| DFA α1 | N | Y | Y |
| VLamax / FatMax | N | Y | Y |
| Glycogen estimation | N | Y | Y |
| CdA estimation | N | Y | Y |
| W'bal (Morton) | N | Y | Y |
| L/R Balance tracking | N | Y | Y |
| Brick Effect | N | N | Y |
| Running Form Degradation | N | N | Y |
| Busso FFM | N | N | Y |
| Kalman Filter | N | N | Y |
| HRV-guided FFM | N | N | Y |
| Injury Risk ML | N | N | Y |
| Polarized Distribution | N | N | Y |
| Heat/Altitude correction | N | N | Y |
| CSV/JSON export | N | N | Y |
| API access | N | N | Y |

---

## Proxy (Auth Guard)

```
apps/web/src/proxy.ts
  - Check for Supabase session cookie
  - Protected paths: /dashboard, /activity/*, /athlete/*, /settings
  - Public paths: /, /login, /signup, /api/webhooks/*
  - Redirect unauthenticated → /login
  - Redirect authenticated on / → /dashboard
```

---

## Work Streams & Dependencies

```
WS1 (Auth Integration) ←── waits for auth agent on main
  ├── Install @supabase/ssr
  ├── Create browser/server/admin clients
  ├── Create proxy.ts
  ├── Migration: user_id on athletes
  ├── RLS policies
  └── DAL: verifySession() + getCurrentTeam()

WS2 (Stripe Subscriptions) ←── independent
  ├── Install stripe
  ├── Migration: plans, subscriptions, narrative_usage tables
  ├── Seed plans data
  ├── POST /api/stripe/checkout
  ├── POST /api/stripe/portal
  ├── POST /api/webhooks/stripe
  └── GET /api/subscription

WS3 (Feature Gating + API Hardening) ←── depends on WS1 + WS2
  ├── hasFeature() helper
  ├── Add auth to all API routes
  ├── Input validation (zod)
  ├── Sanitize error responses
  ├── File upload validation (50MB, .fit/.json only)
  └── Narrative usage counter

WS4 (Settings & Profile) ←── depends on WS1
  ├── Settings page connected to real data
  ├── Profile CRUD via authenticated user
  ├── Upload flow with auth
  └── Subscription management UI (links to Stripe portal)

WS5 (Production Readiness) ←── depends on WS3
  ├── error.tsx + global-error.tsx
  ├── not-found.tsx
  ├── Security headers
  ├── .env.example
  └── Build verification
```

---

## Out of Scope

- Garmin OAuth full implementation (scaffold only)
- Email notifications
- PWA / mobile app
- Team management UI (invite/remove members)
- Admin panel
- Analytics / telemetry
- CI/CD pipeline
