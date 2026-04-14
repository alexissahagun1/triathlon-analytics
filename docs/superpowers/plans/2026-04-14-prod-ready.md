# TibuAI Production-Ready Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect all existing pieces — add Supabase Auth integration, Stripe subscriptions, feature gating, API hardening, and production readiness — respecting the 3 pricing tiers (Free/$0, Athlete/$99 MXN, Elite/$199 MXN).

**Architecture:** Supabase Auth via `@supabase/ssr` with `proxy.ts` (Next.js 16 convention) for route protection. Stripe Checkout (hosted) for subscriptions with webhook-driven state sync. Feature gating via server-side `hasFeature()` helper backed by a JSONB plans table. All API routes hardened with session verification, input validation (zod), and sanitized errors.

**Tech Stack:** Next.js 16 (App Router), Supabase Auth + `@supabase/ssr`, Stripe (hosted Checkout + Customer Portal), zod, TypeScript

**Spec:** `docs/superpowers/specs/2026-04-14-prod-ready-design.md`

---

## File Structure

### New Files
```
apps/web/src/
  lib/
    supabase/
      browser.ts          — createBrowserClient() for client components
      server.ts           — createServerClient() for server components + route handlers
      admin.ts            — createClient() with service role key (webhooks, admin ops)
    dal.ts                — Data Access Layer: verifySession(), getCurrentTeam(), getCurrentAthlete()
    feature-gate.ts       — hasFeature(), getTeamPlan(), PLAN_FEATURES constant
    stripe.ts             — Stripe client singleton
    validation.ts         — zod schemas for API inputs
  proxy.ts                — Next.js 16 auth guard (was middleware.ts)
  app/
    (auth)/
      login/page.tsx      — Login page
      signup/page.tsx      — Signup page
      layout.tsx           — Auth layout (centered card)
    (app)/
      api/
        stripe/
          checkout/route.ts  — Create Stripe Checkout session
          portal/route.ts    — Create Stripe Customer Portal session
        webhooks/
          stripe/route.ts    — Stripe webhook handler
        subscription/route.ts — Get current subscription
      error.tsx              — App error boundary
    global-error.tsx         — Global error boundary
    not-found.tsx            — 404 page

supabase/migrations/
  002_auth_and_subscriptions.sql — user_id, plans, subscriptions, narrative_usage, RLS
```

### Modified Files
```
apps/web/src/
  lib/
    supabase.ts            — DELETE (replaced by supabase/ directory)
    api.ts                 — Add auth headers, error handling
    athlete-summary.ts     — Use admin client instead of old supabase import
  app/
    (app)/
      layout.tsx           — Add auth check
      api/activities/upload/route.ts     — Add auth + feature gating + validation
      api/activities/[id]/route.ts       — Add auth
      api/athletes/route.ts              — Add auth
      api/athletes/[id]/route.ts         — Add auth + scope to own record
      api/athletes/[id]/activities/route.ts — Add auth
      api/team/overview/route.ts         — Add auth
      api/team/rankings/route.ts         — Add auth
      settings/page.tsx                  — Connect to auth user, add subscription section
    providers.tsx           — Add Supabase auth provider
  components/
    landing/Pricing.tsx     — Wire CTA buttons to checkout/signup

apps/web/next.config.ts    — Add security headers
apps/web/package.json      — Add dependencies
package.json               — No changes needed
```

---

## Task 1: Install Dependencies & Supabase Client Refactor

**Files:**
- Create: `apps/web/src/lib/supabase/browser.ts`
- Create: `apps/web/src/lib/supabase/server.ts`
- Create: `apps/web/src/lib/supabase/admin.ts`
- Delete: `apps/web/src/lib/supabase.ts`

- [ ] **Step 1: Install packages**

Run:
```bash
cd apps/web && npm install @supabase/ssr stripe zod
```
Expected: packages added to package.json

- [ ] **Step 2: Create browser client**

Create `apps/web/src/lib/supabase/browser.ts`:
```typescript
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 3: Create server client**

Create `apps/web/src/lib/supabase/server.ts`:
```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            try {
              cookieStore.set(name, value, options);
            } catch {
              // Ignore in Server Components (read-only cookies)
            }
          }
        },
      },
    },
  );
}
```

- [ ] **Step 4: Create admin client**

Create `apps/web/src/lib/supabase/admin.ts`:
```typescript
import { createClient } from '@supabase/supabase-js';

// Service role client — server-side only, bypasses RLS
// Used for: webhooks, background jobs, admin operations
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}
```

- [ ] **Step 5: Update athlete-summary.ts to use admin client**

In `apps/web/src/lib/athlete-summary.ts`, replace line 1:
```typescript
// OLD: import { supabase } from './supabase.js';
// NEW:
import { createAdminClient } from './supabase/admin.js';

const supabase = createAdminClient();
```

- [ ] **Step 6: Delete old supabase.ts**

Delete `apps/web/src/lib/supabase.ts`

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "refactor: replace single supabase client with browser/server/admin clients

Install @supabase/ssr, stripe, zod. Split supabase.ts into three clients:
browser (anon key, client components), server (anon key, cookies),
admin (service role, server-only for webhooks)."
```

---

## Task 2: Database Migration — Auth, Plans, Subscriptions, RLS

**Files:**
- Create: `supabase/migrations/002_auth_and_subscriptions.sql`

- [ ] **Step 1: Write migration**

Create `supabase/migrations/002_auth_and_subscriptions.sql`:
```sql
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
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/002_auth_and_subscriptions.sql
git commit -m "feat: add migration for auth linking, plans, subscriptions, and hardened RLS

- athletes.user_id references auth.users
- plans table with Free/Athlete/Elite feature sets (JSONB)
- subscriptions table with Stripe fields
- narrative_usage for Free tier limit tracking
- Replace open RLS policies with team-scoped access"
```

---

## Task 3: Data Access Layer (DAL) & Feature Gating

**Files:**
- Create: `apps/web/src/lib/dal.ts`
- Create: `apps/web/src/lib/feature-gate.ts`
- Create: `apps/web/src/lib/validation.ts`
- Create: `apps/web/src/lib/stripe.ts`

- [ ] **Step 1: Create DAL**

Create `apps/web/src/lib/dal.ts`:
```typescript
import { createClient } from '@/lib/supabase/server.js';
import { redirect } from 'next/navigation';

export interface SessionUser {
  id: string;
  email: string;
}

export interface TeamContext {
  user: SessionUser;
  athleteId: string;
  teamId: string;
  isCoach: boolean;
}

export async function verifySession(): Promise<SessionUser> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  return { id: user.id, email: user.email! };
}

export async function getTeamContext(): Promise<TeamContext> {
  const user = await verifySession();
  const supabase = await createClient();

  const { data: athlete, error } = await supabase
    .from('athletes')
    .select('id, team_id, is_coach')
    .eq('user_id', user.id)
    .single();

  if (error || !athlete) {
    redirect('/login');
  }

  return {
    user,
    athleteId: athlete.id,
    teamId: athlete.team_id,
    isCoach: athlete.is_coach ?? false,
  };
}

export async function verifySessionForApi(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { id: user.id, email: user.email! } : null;
}

export async function getTeamContextForApi(): Promise<TeamContext | null> {
  const user = await verifySessionForApi();
  if (!user) return null;

  const supabase = await createClient();
  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, team_id, is_coach')
    .eq('user_id', user.id)
    .single();

  if (!athlete) return null;

  return {
    user,
    athleteId: athlete.id,
    teamId: athlete.team_id,
    isCoach: athlete.is_coach ?? false,
  };
}
```

- [ ] **Step 2: Create feature gating**

Create `apps/web/src/lib/feature-gate.ts`:
```typescript
import { createClient } from '@/lib/supabase/server.js';

export type PlanFeature =
  | 'basic_metrics' | 'power_hr_zones' | 'best_efforts'
  | 'durability' | 'dfa_alpha1' | 'vlamax' | 'glycogen' | 'cda'
  | 'wbal' | 'lr_balance'
  | 'brick_effect' | 'running_form' | 'busso_ffm' | 'kalman_ffm'
  | 'hrv_ffm' | 'injury_risk_ml' | 'polarized_dist' | 'heat_altitude'
  | 'csv_export' | 'json_export' | 'api_access';

export interface TeamPlan {
  planId: string;
  planName: string;
  features: Record<PlanFeature, boolean>;
  maxNarrativesPerMonth: number | null;
  status: string;
}

export async function getTeamPlan(teamId: string): Promise<TeamPlan> {
  const supabase = await createClient();

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('plan_id, status, plans(name, features, max_narratives_per_month)')
    .eq('team_id', teamId)
    .in('status', ['active', 'trialing'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!sub || !sub.plans) {
    // Default to free plan
    const { data: freePlan } = await supabase
      .from('plans')
      .select('name, features, max_narratives_per_month')
      .eq('id', 'free')
      .single();

    return {
      planId: 'free',
      planName: freePlan?.name ?? 'Free',
      features: (freePlan?.features ?? {}) as Record<PlanFeature, boolean>,
      maxNarrativesPerMonth: freePlan?.max_narratives_per_month ?? 3,
      status: 'active',
    };
  }

  const plan = sub.plans as unknown as {
    name: string;
    features: Record<PlanFeature, boolean>;
    max_narratives_per_month: number | null;
  };

  return {
    planId: sub.plan_id,
    planName: plan.name,
    features: plan.features,
    maxNarrativesPerMonth: plan.max_narratives_per_month,
    status: sub.status,
  };
}

export async function hasFeature(teamId: string, feature: PlanFeature): Promise<boolean> {
  const plan = await getTeamPlan(teamId);
  return plan.features[feature] === true;
}

export async function checkNarrativeQuota(teamId: string): Promise<{ allowed: boolean; used: number; limit: number | null }> {
  const plan = await getTeamPlan(teamId);

  if (plan.maxNarrativesPerMonth === null) {
    return { allowed: true, used: 0, limit: null };
  }

  const supabase = await createClient();
  const month = new Date().toISOString().slice(0, 7); // '2026-04'

  const { count } = await supabase
    .from('narrative_usage')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId)
    .eq('month', month);

  const used = count ?? 0;

  return {
    allowed: used < plan.maxNarrativesPerMonth,
    used,
    limit: plan.maxNarrativesPerMonth,
  };
}
```

- [ ] **Step 3: Create validation schemas**

Create `apps/web/src/lib/validation.ts`:
```typescript
import { z } from 'zod';

export const updateAthleteSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  weight_kg: z.number().min(30).max(200).optional(),
  ftp: z.number().int().min(50).max(600).optional(),
  cp: z.number().int().min(50).max(600).optional(),
  w_prime: z.number().int().min(5000).max(40000).optional(),
  max_hr: z.number().int().min(100).max(250).optional(),
  lthr: z.number().int().min(80).max(220).optional(),
  resting_hr: z.number().int().min(25).max(100).optional(),
  vo2max: z.number().min(20).max(100).optional(),
  avatar_url: z.string().url().max(500).optional(),
});

export const createAthleteSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().optional(),
  team_id: z.string().uuid(),
  weight_kg: z.number().min(30).max(200).optional().default(70),
  ftp: z.number().int().min(50).max(600).optional(),
  cp: z.number().int().min(50).max(600).optional(),
  w_prime: z.number().int().min(5000).max(40000).optional(),
  max_hr: z.number().int().min(100).max(250).optional(),
  lthr: z.number().int().min(80).max(220).optional(),
  resting_hr: z.number().int().min(25).max(100).optional(),
  vo2max: z.number().min(20).max(100).optional(),
});

export const checkoutSchema = z.object({
  planId: z.enum(['athlete', 'elite']),
});

export function safeError(err: unknown): string {
  if (err instanceof z.ZodError) {
    return err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
  }
  return 'An unexpected error occurred';
}
```

- [ ] **Step 4: Create Stripe client**

Create `apps/web/src/lib/stripe.ts`:
```typescript
import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-03-31.basil',
  typescript: true,
});
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/dal.ts apps/web/src/lib/feature-gate.ts apps/web/src/lib/validation.ts apps/web/src/lib/stripe.ts
git commit -m "feat: add DAL, feature gating, validation schemas, and Stripe client

- DAL: verifySession(), getTeamContext() for pages/API routes
- Feature gate: hasFeature(), getTeamPlan(), checkNarrativeQuota()
- Zod schemas for athlete CRUD and checkout
- Stripe client singleton"
```

---

## Task 4: Proxy (Auth Guard)

**Files:**
- Create: `apps/web/src/proxy.ts`

- [ ] **Step 1: Create proxy**

Create `apps/web/src/proxy.ts`:
```typescript
import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const protectedPaths = ['/dashboard', '/activity', '/athlete', '/settings'];
const authPaths = ['/login', '/signup'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Create supabase client with request/response cookie handling
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Refresh session (important for token rotation)
  const { data: { user } } = await supabase.auth.getUser();

  const isProtected = protectedPaths.some(p => pathname.startsWith(p));
  const isAuthPage = authPaths.some(p => pathname.startsWith(p));

  // Redirect unauthenticated users away from protected routes
  if (isProtected && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated users away from auth pages
  if (isAuthPage && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/proxy.ts
git commit -m "feat: add proxy.ts auth guard (Next.js 16 convention)

Protects /dashboard, /activity/*, /athlete/*, /settings routes.
Redirects unauthenticated users to /login.
Refreshes Supabase session tokens on each request.
Excludes webhook endpoints and static assets."
```

---

## Task 5: Auth Pages (Login/Signup)

**Files:**
- Create: `apps/web/src/app/(auth)/layout.tsx`
- Create: `apps/web/src/app/(auth)/login/page.tsx`
- Create: `apps/web/src/app/(auth)/signup/page.tsx`

- [ ] **Step 1: Create auth layout**

Create `apps/web/src/app/(auth)/layout.tsx`:
```typescript
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-0 px-4">
      <div className="w-full max-w-[400px]">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create login page**

Create `apps/web/src/app/(auth)/login/page.tsx`:
```typescript
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/browser.js';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/dashboard';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push(next);
    router.refresh();
  };

  return (
    <form onSubmit={handleLogin}>
      <h1 className="text-[28px] font-light tracking-tight text-text-1 mb-1">
        Iniciar sesion
      </h1>
      <p className="text-[13px] text-text-3 mb-8">
        Accede a tu cuenta de TibuAI
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-danger-dim text-danger text-[12px]">
          {error}
        </div>
      )}

      <div className="space-y-4 mb-6">
        <div>
          <label htmlFor="email" className="text-[10px] text-text-3 block mb-1.5">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 focus:border-accent focus:outline-none transition-colors"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-[10px] text-text-3 block mb-1.5">Contrasena</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 focus:border-accent focus:outline-none transition-colors"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full min-h-[44px] text-[12px] font-medium bg-accent text-surface-0 py-3 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Entrando...' : 'Entrar'}
      </button>

      <p className="text-[11px] text-text-3 text-center mt-6">
        No tienes cuenta?{' '}
        <Link href="/signup" className="text-accent hover:underline">
          Registrate
        </Link>
      </p>
    </form>
  );
}
```

- [ ] **Step 3: Create signup page**

Create `apps/web/src/app/(auth)/signup/page.tsx`:
```typescript
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/browser.js';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();

    // 1. Sign up auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (!authData.user) {
      setError('Error inesperado');
      setLoading(false);
      return;
    }

    // 2. Create team + athlete record via API
    const res = await fetch('/api/athletes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email }),
    });

    if (!res.ok) {
      setError('Cuenta creada pero hubo un error al configurar el perfil');
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  };

  return (
    <form onSubmit={handleSignup}>
      <h1 className="text-[28px] font-light tracking-tight text-text-1 mb-1">
        Crear cuenta
      </h1>
      <p className="text-[13px] text-text-3 mb-8">
        Plan Free incluido — mejora cuando quieras
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-danger-dim text-danger text-[12px]">
          {error}
        </div>
      )}

      <div className="space-y-4 mb-6">
        <div>
          <label htmlFor="name" className="text-[10px] text-text-3 block mb-1.5">Nombre</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 focus:border-accent focus:outline-none transition-colors"
          />
        </div>
        <div>
          <label htmlFor="email" className="text-[10px] text-text-3 block mb-1.5">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 focus:border-accent focus:outline-none transition-colors"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-[10px] text-text-3 block mb-1.5">Contrasena (min 6 caracteres)</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 focus:border-accent focus:outline-none transition-colors"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full min-h-[44px] text-[12px] font-medium bg-accent text-surface-0 py-3 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Creando...' : 'Crear cuenta'}
      </button>

      <p className="text-[11px] text-text-3 text-center mt-6">
        Ya tienes cuenta?{' '}
        <Link href="/login" className="text-accent hover:underline">
          Inicia sesion
        </Link>
      </p>
    </form>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/app/\(auth\)/
git commit -m "feat: add login and signup pages with Supabase Auth

Email/password auth flow. Signup creates auth user + athlete record.
Login redirects to 'next' param or /dashboard.
Styled consistently with existing TibuAI design system."
```

---

## Task 6: Stripe Checkout, Portal & Webhook API Routes

**Files:**
- Create: `apps/web/src/app/(app)/api/stripe/checkout/route.ts`
- Create: `apps/web/src/app/(app)/api/stripe/portal/route.ts`
- Create: `apps/web/src/app/api/webhooks/stripe/route.ts` (outside (app) — no auth)
- Create: `apps/web/src/app/(app)/api/subscription/route.ts`

- [ ] **Step 1: Create Stripe Checkout route**

Create `apps/web/src/app/(app)/api/stripe/checkout/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe.js';
import { getTeamContextForApi } from '@/lib/dal.js';
import { checkoutSchema, safeError } from '@/lib/validation.js';
import { createAdminClient } from '@/lib/supabase/admin.js';

export async function POST(request: Request) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { planId } = checkoutSchema.parse(body);

    const admin = createAdminClient();

    // Get plan's Stripe price
    const { data: plan } = await admin
      .from('plans')
      .select('stripe_price_id')
      .eq('id', planId)
      .single();

    if (!plan?.stripe_price_id) {
      return NextResponse.json({ error: 'Plan not found or not purchasable' }, { status: 400 });
    }

    // Get or create Stripe customer
    const { data: team } = await admin
      .from('teams')
      .select('id, name, stripe_customer_id')
      .eq('id', ctx.teamId)
      .single();

    let customerId = team?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: ctx.user.email,
        name: team?.name ?? undefined,
        metadata: { team_id: ctx.teamId },
      });
      customerId = customer.id;

      await admin
        .from('teams')
        .update({ stripe_customer_id: customerId })
        .eq('id', ctx.teamId);
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      currency: 'mxn',
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      success_url: `${request.headers.get('origin')}/settings?checkout=success`,
      cancel_url: `${request.headers.get('origin')}/settings?checkout=cancel`,
      metadata: {
        team_id: ctx.teamId,
        plan_id: planId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json({ error: safeError(err) }, { status: 400 });
  }
}
```

- [ ] **Step 2: Create Stripe Portal route**

Create `apps/web/src/app/(app)/api/stripe/portal/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe.js';
import { getTeamContextForApi } from '@/lib/dal.js';
import { createAdminClient } from '@/lib/supabase/admin.js';

export async function POST(request: Request) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: team } = await admin
    .from('teams')
    .select('stripe_customer_id')
    .eq('id', ctx.teamId)
    .single();

  if (!team?.stripe_customer_id) {
    return NextResponse.json({ error: 'No subscription found' }, { status: 404 });
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: team.stripe_customer_id,
    return_url: `${request.headers.get('origin')}/settings`,
  });

  return NextResponse.json({ url: session.url });
}
```

- [ ] **Step 3: Create Stripe Webhook route**

Create `apps/web/src/app/api/webhooks/stripe/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe.js';
import { createAdminClient } from '@/lib/supabase/admin.js';
import type Stripe from 'stripe';

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const admin = createAdminClient();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const teamId = session.metadata?.team_id;
      const planId = session.metadata?.plan_id;
      const subscriptionId = session.subscription as string;

      if (!teamId || !planId) break;

      // Fetch subscription details from Stripe
      const sub = await stripe.subscriptions.retrieve(subscriptionId);

      await admin.from('subscriptions').upsert({
        team_id: teamId,
        plan_id: planId,
        stripe_customer_id: session.customer as string,
        stripe_subscription_id: subscriptionId,
        status: sub.status,
        current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
        current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        cancel_at_period_end: sub.cancel_at_period_end,
      }, {
        onConflict: 'stripe_subscription_id',
      });

      break;
    }

    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoice.subscription as string;
      if (!subscriptionId) break;

      const sub = await stripe.subscriptions.retrieve(subscriptionId);

      await admin
        .from('subscriptions')
        .update({
          status: 'active',
          current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscriptionId);

      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoice.subscription as string;
      if (!subscriptionId) break;

      await admin
        .from('subscriptions')
        .update({
          status: 'past_due',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscriptionId);

      break;
    }

    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription;

      await admin
        .from('subscriptions')
        .update({
          status: sub.status,
          cancel_at_period_end: sub.cancel_at_period_end,
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', sub.id);

      break;
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;

      await admin
        .from('subscriptions')
        .update({
          status: 'canceled',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', sub.id);

      break;
    }
  }

  return NextResponse.json({ received: true });
}
```

- [ ] **Step 4: Create subscription status route**

Create `apps/web/src/app/(app)/api/subscription/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { getTeamContextForApi } from '@/lib/dal.js';
import { getTeamPlan, checkNarrativeQuota } from '@/lib/feature-gate.js';

export async function GET() {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [plan, quota] = await Promise.all([
    getTeamPlan(ctx.teamId),
    checkNarrativeQuota(ctx.teamId),
  ]);

  return NextResponse.json({
    plan: {
      id: plan.planId,
      name: plan.planName,
      status: plan.status,
      features: plan.features,
    },
    narrativeQuota: quota,
  });
}
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/\(app\)/api/stripe/ apps/web/src/app/api/webhooks/stripe/ apps/web/src/app/\(app\)/api/subscription/
git commit -m "feat: add Stripe Checkout, Portal, webhook, and subscription API routes

- POST /api/stripe/checkout: creates Stripe Checkout session (MXN)
- POST /api/stripe/portal: creates Customer Portal session
- POST /api/webhooks/stripe: handles subscription lifecycle events
- GET /api/subscription: returns current plan + narrative quota"
```

---

## Task 7: Harden All Existing API Routes

**Files:**
- Modify: `apps/web/src/app/(app)/api/activities/upload/route.ts`
- Modify: `apps/web/src/app/(app)/api/activities/[id]/route.ts`
- Modify: `apps/web/src/app/(app)/api/athletes/route.ts`
- Modify: `apps/web/src/app/(app)/api/athletes/[id]/route.ts`
- Modify: `apps/web/src/app/(app)/api/athletes/[id]/activities/route.ts`
- Modify: `apps/web/src/app/(app)/api/team/overview/route.ts`
- Modify: `apps/web/src/app/(app)/api/team/rankings/route.ts`

- [ ] **Step 1: Harden upload route**

Replace `apps/web/src/app/(app)/api/activities/upload/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { createAdminClient } from '@/lib/supabase/admin.js';
import { getTeamContextForApi } from '@/lib/dal.js';
import { hasFeature, checkNarrativeQuota } from '@/lib/feature-gate.js';
import { safeError } from '@/lib/validation.js';
import { parseGCJson, parseFitFile, analyzeActivity } from '@triathlon/engine';
import type { AthleteConfig } from '@triathlon/engine';
import { refreshAthleteSummary } from '@/lib/athlete-summary.js';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: Request) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File too large (max 50MB)' }, { status: 400 });
    }

    const filename = file.name.toLowerCase();
    if (!filename.endsWith('.fit') && !filename.endsWith('.json')) {
      return NextResponse.json({ error: 'Only .fit and .json files supported' }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: athlete } = await supabase
      .from('athletes')
      .select('*')
      .eq('id', ctx.athleteId)
      .single();

    if (!athlete) {
      return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
    }

    let activity;

    if (filename.endsWith('.fit')) {
      const buffer = await file.arrayBuffer();
      activity = await parseFitFile(buffer);
    } else {
      const text = await file.text();
      const json = JSON.parse(text);
      activity = parseGCJson(json);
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

    // Use admin client for insert (RLS allows insert for own athlete)
    const admin = createAdminClient();

    const { data: stored, error: insertErr } = await admin
      .from('activities')
      .insert({
        athlete_id: ctx.athleteId,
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

    await admin
      .from('activity_samples')
      .insert({
        activity_id: stored!.id,
        samples: activity.samples,
      });

    await refreshAthleteSummary(ctx.athleteId);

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
    return NextResponse.json({ error: safeError(err) }, { status: 500 });
  }
}
```

- [ ] **Step 2: Harden activity detail route**

Replace `apps/web/src/app/(app)/api/activities/[id]/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { getTeamContextForApi } from '@/lib/dal.js';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: activity, error } = await supabase
    .from('activities')
    .select('*, athletes(name, weight_kg, ftp)')
    .eq('id', id)
    .single();

  if (error || !activity) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  const { data: sampleRow } = await supabase
    .from('activity_samples')
    .select('samples')
    .eq('activity_id', id)
    .single();

  return NextResponse.json({
    ...activity,
    samples: sampleRow?.samples ?? null,
  });
}
```

- [ ] **Step 3: Harden athletes list route**

Replace `apps/web/src/app/(app)/api/athletes/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { createAdminClient } from '@/lib/supabase/admin.js';
import { getTeamContextForApi } from '@/lib/dal.js';
import { createAthleteSchema, safeError } from '@/lib/validation.js';

export async function GET() {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();

  const { data: athletes, error } = await supabase
    .from('athletes')
    .select('*, teams(name)')
    .order('name');

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch athletes' }, { status: 500 });
  }

  return NextResponse.json(athletes);
}

export async function POST(request: Request) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validated = createAthleteSchema.parse(body);

    const admin = createAdminClient();

    const { data: team } = await admin
      .from('teams')
      .select('id')
      .eq('id', validated.team_id)
      .single();

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const { data: athlete, error } = await admin
      .from('athletes')
      .insert(validated)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(athlete, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: safeError(err) }, { status: 400 });
  }
}
```

- [ ] **Step 4: Harden athlete detail route**

Replace `apps/web/src/app/(app)/api/athletes/[id]/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { getTeamContextForApi } from '@/lib/dal.js';
import { updateAthleteSchema, safeError } from '@/lib/validation.js';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: athlete, error } = await supabase
    .from('athletes')
    .select('*, teams(name)')
    .eq('id', id)
    .single();

  if (error || !athlete) {
    return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
  }

  const { data: activities } = await supabase
    .from('activities')
    .select('id, sport, start_time, duration_secs, distance_km')
    .eq('athlete_id', id)
    .order('start_time', { ascending: false })
    .limit(10);

  return NextResponse.json({ ...athlete, activities: activities ?? [] });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  // Users can only update their own athlete record
  if (id !== ctx.athleteId && !ctx.isCoach) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validated = updateAthleteSchema.parse(body);

    const supabase = await createClient();

    const { data: athlete, error } = await supabase
      .from('athletes')
      .update({ ...validated, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
    }

    return NextResponse.json(athlete);
  } catch (err) {
    return NextResponse.json({ error: safeError(err) }, { status: 400 });
  }
}
```

- [ ] **Step 5: Harden athlete activities route**

Replace `apps/web/src/app/(app)/api/athletes/[id]/activities/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { getTeamContextForApi } from '@/lib/dal.js';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)));
  const offset = (page - 1) * limit;

  const supabase = await createClient();

  const [activitiesResult, countResult] = await Promise.all([
    supabase
      .from('activities')
      .select('id, sport, start_time, duration_secs, distance_km, source_filename, device_name')
      .eq('athlete_id', id)
      .order('start_time', { ascending: false })
      .range(offset, offset + limit - 1),
    supabase
      .from('activities')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', id),
  ]);

  return NextResponse.json({
    activities: activitiesResult.data ?? [],
    pagination: {
      page,
      limit,
      total: countResult.count ?? 0,
      totalPages: Math.ceil((countResult.count ?? 0) / limit),
    },
  });
}
```

- [ ] **Step 6: Harden team overview route**

Replace `apps/web/src/app/(app)/api/team/overview/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { getTeamContextForApi } from '@/lib/dal.js';

export async function GET() {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();

  const { data: athletes, error } = await supabase
    .from('athletes')
    .select('id, name, email, avatar_url, ftp, weight_kg, latest_metrics, is_coach')
    .order('name');

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch team' }, { status: 500 });
  }

  const overview = (athletes ?? []).map((a) => {
    const metrics = a.latest_metrics as Record<string, unknown> | null;
    return {
      id: a.id,
      name: a.name,
      email: a.email,
      avatar: a.avatar_url,
      ftp: a.ftp,
      weightKg: a.weight_kg,
      isCoach: a.is_coach,
      lastActivityDate: (metrics?.lastActivityDate as string) ?? null,
      lastActivitySport: (metrics?.lastActivitySport as string) ?? null,
      ctl: (metrics?.ctl as number) ?? 0,
      atl: (metrics?.atl as number) ?? 0,
      tsb: (metrics?.tsb as number) ?? 0,
      injuryRiskLevel: (metrics?.injuryRiskLevel as string) ?? 'low',
      acwr: (metrics?.acwr as number) ?? 0,
      monotony: (metrics?.monotony as number) ?? 0,
      weekSessionsDone: (metrics?.weekSessionsDone as number) ?? 0,
      weekSessionsPlanned: (metrics?.weekSessionsPlanned as number) ?? null,
      redFlags: (metrics?.redFlags as string[]) ?? [],
    };
  });

  return NextResponse.json({ athletes: overview, count: overview.length });
}
```

- [ ] **Step 7: Harden team rankings route**

Replace `apps/web/src/app/(app)/api/team/rankings/route.ts` with:
```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';
import { getTeamContextForApi } from '@/lib/dal.js';

export async function GET(request: Request) {
  const ctx = await getTeamContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const metric = url.searchParams.get('metric') ?? 'tss';
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') ?? '30', 10)));

  const since = new Date();
  since.setDate(since.getDate() - days);

  const supabase = await createClient();

  const { data: athletes } = await supabase
    .from('athletes')
    .select('id, name');

  const { data: activities } = await supabase
    .from('activities')
    .select('athlete_id, metrics, duration_secs, distance_km')
    .gte('start_time', since.toISOString());

  const actByAthlete = new Map<string, typeof activities>();
  for (const act of activities ?? []) {
    const list = actByAthlete.get(act.athlete_id) ?? [];
    list.push(act);
    actByAthlete.set(act.athlete_id, list);
  }

  const rankings = (athletes ?? [])
    .map((athlete) => {
      const acts = actByAthlete.get(athlete.id) ?? [];
      let value = 0;

      for (const act of acts) {
        if (metric === 'tss' && act.metrics) {
          value += (act.metrics as Record<string, number>).tss ?? 0;
        } else if (metric === 'duration') {
          value += act.duration_secs;
        } else if (metric === 'distance') {
          value += act.distance_km;
        } else if (metric === 'activities') {
          value += 1;
        }
      }

      return {
        athleteId: athlete.id,
        name: athlete.name,
        metric,
        value: Math.round(value * 10) / 10,
        activityCount: acts.length,
      };
    })
    .sort((a, b) => b.value - a.value);

  return NextResponse.json({ metric, days, rankings });
}
```

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/app/\(app\)/api/
git commit -m "feat: harden all API routes with auth, validation, and sanitized errors

All routes now require authentication via getTeamContextForApi().
Upload route: 50MB limit, .fit/.json validation only.
Athletes PATCH: only own record (or coach).
Error responses sanitized — no stack traces leaked.
RLS provides secondary defense at database level."
```

---

## Task 8: Update Client-Side Code (api.ts, providers, settings)

**Files:**
- Modify: `apps/web/src/lib/api.ts`
- Modify: `apps/web/src/app/providers.tsx`
- Modify: `apps/web/src/app/(app)/settings/page.tsx`

- [ ] **Step 1: Update api.ts to handle auth errors**

Replace `apps/web/src/lib/api.ts` with:
```typescript
const BASE = '';

async function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error ?? 'Request failed');
  }
  return res;
}

export async function fetchTeamOverview() {
  const res = await authFetch(`${BASE}/api/team/overview`);
  return res.json();
}

export async function fetchTeamRankings(metric = 'tss', days = 30) {
  const res = await authFetch(`${BASE}/api/team/rankings?metric=${metric}&days=${days}`);
  return res.json();
}

export async function fetchAthletes() {
  const res = await authFetch(`${BASE}/api/athletes`);
  return res.json();
}

export async function fetchAthlete(id: string) {
  const res = await authFetch(`${BASE}/api/athletes/${id}`);
  return res.json();
}

export async function fetchAthleteActivities(id: string, page = 1, limit = 20) {
  const res = await authFetch(`${BASE}/api/athletes/${id}/activities?page=${page}&limit=${limit}`);
  return res.json();
}

export async function fetchActivity(id: string) {
  const res = await authFetch(`${BASE}/api/activities/${id}`);
  return res.json();
}

export async function updateAthlete(id: string, data: Record<string, unknown>) {
  const res = await authFetch(`${BASE}/api/athletes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function uploadActivity(file: File) {
  const form = new FormData();
  form.append('file', file);
  const res = await authFetch(`${BASE}/api/activities/upload`, {
    method: 'POST',
    body: form,
  });
  return res.json();
}

export async function fetchSubscription() {
  const res = await authFetch(`${BASE}/api/subscription`);
  return res.json();
}

export async function createCheckoutSession(planId: 'athlete' | 'elite') {
  const res = await authFetch(`${BASE}/api/stripe/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId }),
  });
  return res.json();
}

export async function createPortalSession() {
  const res = await authFetch(`${BASE}/api/stripe/portal`, {
    method: 'POST',
  });
  return res.json();
}
```

- [ ] **Step 2: Update settings page**

Replace `apps/web/src/app/(app)/settings/page.tsx` — connect to real auth user, add subscription section:
```typescript
'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';
import {
  updateAthlete,
  uploadActivity,
  fetchSubscription,
  createCheckoutSession,
  createPortalSession,
} from '@/lib/api';
import { createClient } from '@/lib/supabase/browser.js';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const { mode, theme, setMode, setTheme } = useMode();
  const [weight, setWeight] = useState('');
  const [ftp, setFtp] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<{ plan: { id: string; name: string }; narrativeQuota: { used: number; limit: number | null } } | null>(null);
  const [athleteId, setAthleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Load athlete profile
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from('athletes')
        .select('id, weight_kg, ftp')
        .eq('user_id', user.id)
        .single();
      if (data) {
        setAthleteId(data.id);
        setWeight(String(data.weight_kg ?? 70));
        setFtp(String(data.ftp ?? ''));
      }
    });

    // Load subscription
    fetchSubscription()
      .then(setSubscription)
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!athleteId) return;
    setSaving(true);
    setSaveResult(null);
    try {
      await updateAthlete(athleteId, {
        weight_kg: parseFloat(weight),
        ftp: ftp ? parseInt(ftp) : undefined,
      });
      setSaveResult('Guardado');
    } catch {
      setSaveResult('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const result = await uploadActivity(file);
      setUploadResult(`Subida: ${result.sport} — ${result.distanceKm?.toFixed(1)}km`);
    } catch {
      setUploadResult('Error al subir');
    } finally {
      setUploading(false);
    }
  };

  const handleCheckout = async (planId: 'athlete' | 'elite') => {
    try {
      const { url } = await createCheckoutSession(planId);
      if (url) window.location.href = url;
    } catch {
      // Handle error
    }
  };

  const handlePortal = async () => {
    try {
      const { url } = await createPortalSession();
      if (url) window.location.href = url;
    } catch {
      // Handle error
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <div className="max-w-[600px] mx-auto px-5 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-8 pb-6 sm:pt-12 sm:pb-8 border-b border-border-1"
      >
        <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
          Ajustes
        </h1>
      </motion.div>

      {/* Subscription */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Plan
        </span>
        {subscription ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[14px] font-medium text-text-1">{subscription.plan.name}</span>
                {subscription.narrativeQuota.limit !== null && (
                  <span className="text-[10px] text-text-3 ml-2">
                    {subscription.narrativeQuota.used}/{subscription.narrativeQuota.limit} insights este mes
                  </span>
                )}
              </div>
              {subscription.plan.id !== 'free' && (
                <button
                  onClick={handlePortal}
                  className="text-[10px] text-accent hover:underline cursor-pointer"
                >
                  Gestionar
                </button>
              )}
            </div>
            {subscription.plan.id === 'free' && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleCheckout('athlete')}
                  className="flex-1 min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                >
                  Athlete — $99/mes
                </button>
                <button
                  onClick={() => handleCheckout('elite')}
                  className="flex-1 min-h-[44px] text-[11px] font-medium border border-accent text-accent py-2 rounded-lg cursor-pointer hover:bg-accent/10 transition-colors"
                >
                  Elite — $199/mes
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-10 bg-surface-1 rounded-lg animate-pulse" />
        )}
      </div>

      {/* Mode */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Modo
        </span>
        <div className="flex gap-3">
          {(['athlete', 'coach'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 min-h-[44px] py-3 px-4 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                mode === m
                  ? 'border-accent bg-accent-dim'
                  : 'border-border-1 hover:border-border-2'
              }`}
            >
              <span className="text-[12px] font-medium text-text-1 block">
                {m === 'athlete' ? 'Atleta' : 'Coach'}
              </span>
              <span className="text-[10px] text-text-3 mt-0.5 block">
                {m === 'athlete' ? 'Explicaciones progresivas' : 'Datos tecnicos, vista equipo'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Tema
        </span>
        <div className="flex gap-3">
          {(['dark', 'light'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`flex-1 min-h-[44px] py-3 px-4 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                theme === t
                  ? 'border-accent bg-accent-dim'
                  : 'border-border-1 hover:border-border-2'
              }`}
            >
              <span className="text-[12px] font-medium text-text-1 block">
                {t === 'dark' ? 'Oscuro' : 'Claro'}
              </span>
              <span className="text-[10px] text-text-3 mt-0.5 block">
                {t === 'dark' ? 'Ideal para sesiones tempranas' : 'Mejor visibilidad exterior'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Profile */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Perfil
        </span>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label htmlFor="weight" className="text-[10px] text-text-3 block mb-1.5">Peso (kg)</label>
            <input
              id="weight"
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] font-data text-text-1 focus:border-accent focus:outline-none transition-colors duration-200"
            />
          </div>
          <div>
            <label htmlFor="ftp" className="text-[10px] text-text-3 block mb-1.5">FTP (W)</label>
            <input
              id="ftp"
              type="number"
              value={ftp}
              onChange={e => setFtp(e.target.value)}
              className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] font-data text-text-1 focus:border-accent focus:outline-none transition-colors duration-200"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          {saveResult && (
            <span className={`text-[11px] ${saveResult.includes('Error') ? 'text-danger' : 'text-positive'}`}>
              {saveResult}
            </span>
          )}
        </div>
      </div>

      {/* Upload */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Subir actividad
        </span>
        <div
          onClick={() => fileRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click(); }}
          role="button"
          tabIndex={0}
          className="border border-dashed border-border-2 rounded-lg py-8 text-center cursor-pointer hover:border-accent/40 transition-colors duration-200"
        >
          <p className="text-[11px] text-text-3">
            {uploading ? 'Subiendo...' : '.FIT o .JSON'}
          </p>
          <p className="text-[10px] text-text-4 mt-1">clic para seleccionar</p>
        </div>
        <input ref={fileRef} type="file" accept=".fit,.json" className="hidden" onChange={handleUpload} />
        {uploadResult && (
          <p className={`text-[11px] mt-2 ${uploadResult.includes('Error') ? 'text-danger' : 'text-positive'}`}>
            {uploadResult}
          </p>
        )}
      </div>

      {/* Logout */}
      <div className="py-6">
        <button
          onClick={handleLogout}
          className="min-h-[44px] text-[11px] font-medium text-danger border border-danger/30 px-5 py-2 rounded-lg cursor-pointer hover:bg-danger/10 transition-colors"
        >
          Cerrar sesion
        </button>
      </div>

      <div className="h-16" />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/api.ts apps/web/src/app/\(app\)/settings/page.tsx
git commit -m "feat: connect settings to auth user, add subscription UI and logout

Settings loads athlete profile from authenticated user.
Upload uses authenticated session (no hardcoded athlete ID).
Subscription section shows current plan, upgrade buttons, portal link.
api.ts handles 401 errors with redirect to /login."
```

---

## Task 9: Production Hardening

**Files:**
- Create: `apps/web/src/app/global-error.tsx`
- Create: `apps/web/src/app/(app)/error.tsx`
- Create: `apps/web/src/app/not-found.tsx`
- Modify: `apps/web/next.config.ts`
- Create: `apps/web/.env.example`

- [ ] **Step 1: Create global error boundary**

Create `apps/web/src/app/global-error.tsx`:
```typescript
'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-[#e0e0e0]">
        <div className="text-center max-w-md px-4">
          <h1 className="text-[24px] font-light mb-2">Algo salio mal</h1>
          <p className="text-[13px] opacity-60 mb-6">
            Error inesperado. Intenta de nuevo.
          </p>
          <button
            onClick={reset}
            className="text-[12px] px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Create app error boundary**

Create `apps/web/src/app/(app)/error.tsx`:
```typescript
'use client';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-[600px] mx-auto px-5 sm:px-8 pt-20 text-center">
      <h1 className="text-[24px] font-light text-text-1 mb-2">Error</h1>
      <p className="text-[13px] text-text-3 mb-6">
        No se pudo cargar esta pagina. Intenta de nuevo.
      </p>
      <button
        onClick={reset}
        className="text-[12px] px-5 py-2.5 rounded-lg bg-accent text-surface-0 hover:opacity-90 transition-opacity cursor-pointer"
      >
        Reintentar
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Create 404 page**

Create `apps/web/src/app/not-found.tsx`:
```typescript
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-0 px-4">
      <div className="text-center max-w-md">
        <h1 className="text-[48px] font-light text-text-1 mb-1">404</h1>
        <p className="text-[13px] text-text-3 mb-6">
          Esta pagina no existe.
        </p>
        <Link
          href="/"
          className="text-[12px] text-accent hover:underline"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Add security headers to next.config.ts**

Replace `apps/web/next.config.ts`:
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: '../../',
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
```

- [ ] **Step 5: Create .env.example**

Create `apps/web/.env.example`:
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# AI
ANTHROPIC_API_KEY=sk-ant-...

# Garmin (future)
# GARMIN_CONSUMER_KEY=
# GARMIN_CONSUMER_SECRET=
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/app/global-error.tsx apps/web/src/app/\(app\)/error.tsx apps/web/src/app/not-found.tsx apps/web/next.config.ts apps/web/.env.example
git commit -m "feat: add error boundaries, 404, security headers, and .env.example

- global-error.tsx: catches unhandled errors in root layout
- error.tsx: catches errors in (app) routes
- not-found.tsx: custom 404 page
- Security headers: X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- .env.example documents all required environment variables"
```

---

## Task 10: Wire Landing Page CTAs to Auth/Checkout

**Files:**
- Modify: `apps/web/src/components/landing/Pricing.tsx`

- [ ] **Step 1: Update Pricing CTA buttons**

In `apps/web/src/components/landing/Pricing.tsx`, add links to the CTA buttons. Replace the `<button>` elements inside the tier map with `<Link>` elements:

Change the button at line 191-200 to:
```typescript
// At top of file, add:
import Link from 'next/link';

// Replace the button with:
<Link
  href={tier.name === 'Free' ? '/signup' : `/signup?plan=${tier.name.toLowerCase()}`}
  className={`font-body text-sm w-full py-3 rounded-full cursor-pointer transition-all hover:opacity-90 hover:scale-105 block text-center ${tier.highlighted ? 'cta-glow' : ''}`}
  style={{
    background: tier.highlighted ? 'var(--landing-accent)' : 'transparent',
    color: tier.highlighted ? '#FFFFFF' : 'var(--landing-text)',
    border: tier.highlighted ? 'none' : '1px solid var(--landing-border)',
  }}
>
  {tier.cta}
</Link>
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/landing/Pricing.tsx
git commit -m "feat: wire pricing CTAs to signup flow

Free tier links to /signup. Paid tiers link to /signup?plan=athlete|elite
for post-signup checkout redirect."
```

---

## Task 11: Build Verification

- [ ] **Step 1: Run build**

```bash
cd apps/web && npm run build
```
Expected: Build succeeds with no errors

- [ ] **Step 2: Run linter**

```bash
cd apps/web && npm run lint
```
Expected: No errors

- [ ] **Step 3: Run engine tests**

```bash
npm run test:engine
```
Expected: All tests pass

- [ ] **Step 4: Fix any issues found in steps 1-3**

Address build errors, lint warnings, or test failures.

- [ ] **Step 5: Final commit if fixes needed**

```bash
git add -A && git commit -m "fix: resolve build/lint issues from production hardening"
```
