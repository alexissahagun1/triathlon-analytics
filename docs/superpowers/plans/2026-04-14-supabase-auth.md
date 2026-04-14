# Supabase Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add production-grade authentication with Supabase Auth (email/password + Google OAuth), proper RLS policies, and polished auth UI to TibuAI.

**Architecture:** Three Supabase clients (browser/server/admin) following `@supabase/ssr` pattern. Database trigger auto-creates athlete on signup. RLS policies enforce data access at DB level. Middleware protects routes and refreshes sessions.

**Tech Stack:** Next.js 16 App Router, @supabase/ssr, @supabase/supabase-js, Supabase Auth (GoTrue), PostgreSQL RLS, Tailwind CSS 4, Framer Motion.

**Spec:** `docs/superpowers/specs/2026-04-14-supabase-auth-design.md`

---

## Task Dependency Graph

```
Task 1 (install @supabase/ssr)
Task 2 (SQL migration) ─── independent of Task 1
Task 3 (supabase clients) ─── depends on Task 1
Task 4 (withAuth wrapper) ─── depends on Task 3
Task 5 (middleware) ─── depends on Task 3
Task 6 (auth UI pages) ─── depends on Task 3
Task 7 (migrate API routes) ─── depends on Task 4
Task 8 (email verification banner) ─── depends on Task 3
Task 9 (navbar logout + user menu) ─── depends on Task 3
Task 10 (config.toml + env updates) ─── independent
```

**Parallelizable groups:**
- Group A (no deps): Task 1, Task 2, Task 10
- Group B (after Task 1→3): Task 4, Task 5, Task 6, Task 8, Task 9
- Group C (after Task 4): Task 7

---

## Task 1: Install @supabase/ssr

**Files:**
- Modify: `apps/web/package.json`

- [ ] **Step 1: Install the package**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npm install @supabase/ssr
```

- [ ] **Step 2: Verify installation**

```bash
cd /Users/sw/Documents/triathlon-analytics && node -e "require('@supabase/ssr')" 2>&1 || echo "FAIL"
```

Expected: No output (success) or module resolves correctly.

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/package.json apps/web/package-lock.json package-lock.json
git commit -m "deps: add @supabase/ssr for Next.js auth integration"
```

---

## Task 2: Database Migration — Auth Schema + RLS

**Files:**
- Create: `supabase/migrations/002_auth_system.sql`

**Context:** The current schema has `athletes.team_id NOT NULL` (will break signup trigger), open RLS policies `using (true)`, and `garmin_tokens` column exposed in athletes table. This migration fixes all of that.

- [ ] **Step 1: Create the migration file**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase migration new auth_system
```

This creates a timestamped file in `supabase/migrations/`. Note the exact filename.

- [ ] **Step 2: Write the migration SQL**

Write this exact content to the new migration file (replace the empty file created by `supabase migration new`):

```sql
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
```

- [ ] **Step 3: Apply migration locally**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase db reset
```

Expected: Migration applies cleanly. Seed data inserts. No errors.

- [ ] **Step 4: Verify schema changes**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase db diff --local
```

Expected: No diff (everything is in the migration).

- [ ] **Step 5: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add supabase/migrations/
git commit -m "feat(db): add auth schema, RLS policies, and signup trigger"
```

---

## Task 3: Supabase Client Architecture (Three Clients)

**Files:**
- Create: `apps/web/src/lib/supabase/client.ts`
- Create: `apps/web/src/lib/supabase/server.ts`
- Create: `apps/web/src/lib/supabase/admin.ts`
- Delete: `apps/web/src/lib/supabase.ts`

**Context:** Currently there is ONE client at `lib/supabase.ts` using `SUPABASE_SERVICE_ROLE_KEY` (security vulnerability). Replace with three properly-scoped clients.

**IMPORTANT:** Before writing these files, read the Next.js middleware docs to check for any Next.js 16 breaking changes:
```bash
ls apps/web/node_modules/next/dist/docs/ 2>/dev/null
```
Also check the `@supabase/ssr` package for the current API:
```bash
cat apps/web/node_modules/@supabase/ssr/dist/index.d.ts 2>/dev/null | head -50
```

- [ ] **Step 1: Create browser client**

Create `apps/web/src/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 2: Create server client**

Create `apps/web/src/lib/supabase/server.ts`:

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServer() {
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
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // setAll called from Server Component — safe to ignore.
            // Middleware will handle the refresh.
          }
        },
      },
    },
  );
}
```

- [ ] **Step 3: Create admin client**

Create `apps/web/src/lib/supabase/admin.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

// Admin client — bypasses RLS. Only use server-side for admin operations.
export function createAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}
```

- [ ] **Step 4: Delete old client**

```bash
rm apps/web/src/lib/supabase.ts
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | head -30
```

Expected: Errors ONLY about files importing the old `@/lib/supabase.js` (which we'll fix in Task 7). The new files themselves should have zero errors.

- [ ] **Step 6: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/lib/supabase/
git commit -m "feat: add three-client Supabase architecture (browser/server/admin)"
```

---

## Task 4: Auth Wrapper for Route Handlers

**Files:**
- Create: `apps/web/src/lib/supabase/auth.ts`

**Context:** Every Route Handler will need to: create server client, get user, get athlete, return 401 if not authenticated. This utility prevents repeating that in 8+ files. It also validates the Origin header for CSRF protection on mutating requests.

- [ ] **Step 1: Create the auth wrapper**

Create `apps/web/src/lib/supabase/auth.ts`:

```typescript
import { NextResponse } from 'next/server';
import { createServer } from './server';
import type { SupabaseClient, User } from '@supabase/supabase-js';

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
  athleteId: string;
}

/**
 * Extracts authenticated user + athlete from the current request context.
 * Returns AuthContext or a NextResponse with 401.
 */
export async function getAuthContext(): Promise<AuthContext | NextResponse> {
  const supabase = await createServer();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id')
    .eq('auth_id', user.id)
    .single();

  if (!athlete) {
    return NextResponse.json({ error: 'Athlete profile not found' }, { status: 401 });
  }

  return { supabase, user, athleteId: athlete.id };
}

/** Type guard: true if the result is an error response */
export function isAuthError(result: AuthContext | NextResponse): result is NextResponse {
  return result instanceof NextResponse;
}

/**
 * CSRF check: validates Origin header for mutating requests.
 * Call at the top of POST/PATCH/DELETE Route Handlers.
 */
export function checkCsrf(request: Request): NextResponse | null {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);

  // Allow same-origin requests and requests with no origin (e.g., server-side)
  if (!origin || origin === url.origin) return null;

  // In development, allow localhost variants
  if (process.env.NODE_ENV === 'development') {
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) return null;
  }

  return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep "supabase/auth"
```

Expected: No errors for this file.

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/lib/supabase/auth.ts
git commit -m "feat: add withAuth wrapper and CSRF check for route handlers"
```

---

## Task 5: Middleware — Route Protection + Session Refresh

**Files:**
- Create: `apps/web/src/middleware.ts`

**Context:** No middleware currently exists. This middleware: (1) refreshes the Supabase session on every request (critical for SSR), (2) protects `/(app)` and `/api` routes, (3) redirects authenticated users away from auth pages.

**IMPORTANT:** Before writing this file, check if Next.js 16 has changes to the middleware API:
```bash
find apps/web/node_modules/next/dist/docs -name "*middleware*" -o -name "*migration*" 2>/dev/null
```
Read any relevant docs found.

- [ ] **Step 1: Create middleware**

Create `apps/web/src/middleware.ts`:

```typescript
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Routes that don't require authentication
const publicRoutes = ['/', '/login', '/signup', '/forgot-password', '/auth/callback', '/auth/confirm'];

function isPublicRoute(pathname: string): boolean {
  return publicRoutes.includes(pathname) || pathname.startsWith('/_next') || pathname.startsWith('/favicon');
}

function isAuthPage(pathname: string): boolean {
  return ['/login', '/signup', '/forgot-password'].includes(pathname);
}

export async function middleware(request: NextRequest) {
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
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: Do NOT use getSession() — it only reads the JWT without validation.
  // getUser() makes a server call to verify the token is still valid.
  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Redirect authenticated users away from auth pages
  if (user && isAuthPage(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  // Protect non-public routes
  if (!user && !isPublicRoute(pathname)) {
    // API routes return 401
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    // Page routes redirect to login
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt
     * - Public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

- [ ] **Step 2: Verify the file compiles**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep "middleware"
```

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/middleware.ts
git commit -m "feat: add middleware for route protection and session refresh"
```

---

## Task 6: Auth UI Pages (Login, Signup, Forgot/Reset Password, Callbacks)

**Files:**
- Create: `apps/web/src/app/(auth)/layout.tsx`
- Create: `apps/web/src/app/(auth)/login/page.tsx`
- Create: `apps/web/src/app/(auth)/signup/page.tsx`
- Create: `apps/web/src/app/(auth)/forgot-password/page.tsx`
- Create: `apps/web/src/app/(auth)/reset-password/page.tsx`
- Create: `apps/web/src/app/auth/callback/route.ts`
- Create: `apps/web/src/app/auth/confirm/route.ts`
- Create: `apps/web/src/components/auth/OAuthButton.tsx`

**Context:** No auth pages exist. The landing page uses Barlow Condensed + JetBrains Mono + GSAP. The app uses Fira Sans + Fira Code. Auth pages should use the app fonts with a clean, minimal layout. The app is in Spanish.

**Design tokens used in the project:** `bg-surface-0`, `bg-surface-1`, `text-text-1`, `text-text-2`, `text-text-3`, `text-accent`, `border-border-1`. These are CSS custom properties already defined in globals.css.

- [ ] **Step 1: Create auth layout**

Create `apps/web/src/app/(auth)/layout.tsx`:

```typescript
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-surface-0 px-4 py-8">
      <div className="w-full max-w-[400px]">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <span className="text-sm font-bold tracking-[0.2em] uppercase text-text-1">
            Tibu
          </span>
          <span className="text-sm font-bold tracking-[0.2em] uppercase text-accent">
            AI
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create OAuth button component**

Create `apps/web/src/components/auth/OAuthButton.tsx`:

```typescript
'use client';

import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';

export default function OAuthButton() {
  const [loading, setLoading] = useState(false);

  async function handleGoogleLogin() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    // No need to setLoading(false) — page navigates away
  }

  return (
    <button
      onClick={handleGoogleLogin}
      disabled={loading}
      className="w-full h-11 flex items-center justify-center gap-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm font-medium hover:bg-surface-1/80 transition-colors duration-200 disabled:opacity-50 cursor-pointer"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
        <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
        <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
        <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
      </svg>
      {loading ? 'Redirigiendo...' : 'Continuar con Google'}
    </button>
  );
}
```

- [ ] **Step 3: Create login page**

Create `apps/web/src/app/(auth)/login/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import OAuthButton from '@/components/auth/OAuthButton';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setLoading(false);
      if (authError.message.includes('Invalid login credentials')) {
        setError('Email o contrasena incorrectos');
      } else if (authError.message.includes('rate')) {
        setError('Demasiados intentos. Intenta de nuevo en unos minutos');
      } else {
        setError('Algo salio mal. Intenta de nuevo');
      }
      return;
    }

    router.push(next);
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Iniciar sesion
      </h1>

      <OAuthButton />

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border-1" />
        <span className="text-xs text-text-3 uppercase tracking-wider">o</span>
        <div className="flex-1 h-px bg-border-1" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="block text-xs font-medium text-text-2 uppercase tracking-wider">
              Contrasena
            </label>
            <Link href="/forgot-password" className="text-xs text-accent hover:text-accent/80 transition-colors">
              Olvidaste tu contrasena?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 pr-10 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
              placeholder="Tu contrasena"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-3 hover:text-text-1 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                {showPassword ? (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4z"/>
                ) : (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4zM1 1l14 14" strokeWidth="1.5" stroke="currentColor" fill="none"/>
                )}
              </svg>
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg bg-accent text-surface-0 text-sm font-semibold hover:bg-accent/90 transition-colors duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        No tienes cuenta?{' '}
        <Link href="/signup" className="text-accent hover:text-accent/80 transition-colors">
          Crear cuenta
        </Link>
      </p>
    </>
  );
}
```

- [ ] **Step 4: Create signup page**

Create `apps/web/src/app/(auth)/signup/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import OAuthButton from '@/components/auth/OAuthButton';

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });

    if (authError) {
      setLoading(false);
      if (authError.message.includes('already registered') || authError.message.includes('already been registered')) {
        setError('Ya existe una cuenta con este email. Quieres iniciar sesion?');
      } else if (authError.message.includes('password')) {
        setError('La contrasena debe tener al menos 8 caracteres con letras y numeros');
      } else if (authError.message.includes('rate')) {
        setError('Demasiados intentos. Intenta de nuevo en unos minutos');
      } else {
        setError('Algo salio mal. Intenta de nuevo');
      }
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Crear cuenta
      </h1>

      <OAuthButton />

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border-1" />
        <span className="text-xs text-text-3 uppercase tracking-wider">o</span>
        <div className="flex-1 h-px bg-border-1" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Nombre
          </label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Tu nombre"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Contrasena
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 pr-10 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
              placeholder="Minimo 8 caracteres"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-3 hover:text-text-1 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                {showPassword ? (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4z"/>
                ) : (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4zM1 1l14 14" strokeWidth="1.5" stroke="currentColor" fill="none"/>
                )}
              </svg>
            </button>
          </div>
          <p className="text-xs text-text-4 mt-1">Minimo 8 caracteres con letras y numeros</p>
        </div>

        {error && (
          <div className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
            {error.includes('iniciar sesion') && (
              <Link href="/login" className="block mt-1 text-accent hover:text-accent/80 transition-colors">
                Ir a iniciar sesion
              </Link>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg bg-accent text-surface-0 text-sm font-semibold hover:bg-accent/90 transition-colors duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        Ya tienes cuenta?{' '}
        <Link href="/login" className="text-accent hover:text-accent/80 transition-colors">
          Iniciar sesion
        </Link>
      </p>
    </>
  );
}
```

- [ ] **Step 5: Create forgot-password page**

Create `apps/web/src/app/(auth)/forgot-password/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);

    if (resetError) {
      setError('Algo salio mal. Intenta de nuevo');
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" className="text-accent" strokeWidth="1.5">
            <path d="M2 5l8 5 8-5M2 5v10h16V5H2z"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-text-1 mb-2">Revisa tu email</h1>
        <p className="text-sm text-text-3 mb-6">
          Si existe una cuenta con <span className="text-text-1">{email}</span>, recibiras un enlace para restablecer tu contrasena.
        </p>
        <Link href="/login" className="text-sm text-accent hover:text-accent/80 transition-colors">
          Volver a iniciar sesion
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-2">
        Restablecer contrasena
      </h1>
      <p className="text-sm text-text-3 text-center mb-8">
        Ingresa tu email y te enviaremos un enlace para restablecer tu contrasena.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="tu@email.com"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg bg-accent text-surface-0 text-sm font-semibold hover:bg-accent/90 transition-colors duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Enviando...' : 'Enviar enlace'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        <Link href="/login" className="text-accent hover:text-accent/80 transition-colors">
          Volver a iniciar sesion
        </Link>
      </p>
    </>
  );
}
```

- [ ] **Step 6: Create reset-password page**

Create `apps/web/src/app/(auth)/reset-password/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres');
      return;
    }

    if (password !== confirm) {
      setError('Las contrasenas no coinciden');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setLoading(false);
      setError('No se pudo actualizar la contrasena. El enlace puede haber expirado.');
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Nueva contrasena
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Nueva contrasena
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Minimo 8 caracteres"
          />
        </div>

        <div>
          <label htmlFor="confirm" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Confirmar contrasena
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Repite la contrasena"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg bg-accent text-surface-0 text-sm font-semibold hover:bg-accent/90 transition-colors duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Actualizando...' : 'Actualizar contrasena'}
        </button>
      </form>
    </>
  );
}
```

- [ ] **Step 7: Create OAuth callback route handler**

Create `apps/web/src/app/auth/callback/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { createServer } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (code) {
    const supabase = await createServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth error — redirect to login with error hint
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
```

- [ ] **Step 8: Create email confirmation route handler**

Create `apps/web/src/app/auth/confirm/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { createServer } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as 'email' | 'recovery' | 'invite' | 'email_change' | null;
  const next = searchParams.get('next') ?? '/dashboard';

  if (tokenHash && type) {
    const supabase = await createServer();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      if (type === 'recovery') {
        return NextResponse.redirect(`${origin}/reset-password`);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=confirmation_failed`);
}
```

- [ ] **Step 9: Verify all files compile**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep -E "(auth|Auth|login|signup)" | head -20
```

Expected: Only errors from files that import the old `@/lib/supabase.js`, not from the new auth files.

- [ ] **Step 10: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/app/\(auth\)/ apps/web/src/app/auth/ apps/web/src/components/auth/
git commit -m "feat: add auth pages (login, signup, forgot/reset password, OAuth callback)"
```

---

## Task 7: Migrate All API Route Handlers to Server Client

**Files:**
- Modify: `apps/web/src/app/(app)/api/athletes/route.ts`
- Modify: `apps/web/src/app/(app)/api/athletes/[id]/route.ts`
- Modify: `apps/web/src/app/(app)/api/athletes/[id]/activities/route.ts`
- Modify: `apps/web/src/app/(app)/api/activities/[id]/route.ts`
- Modify: `apps/web/src/app/(app)/api/activities/upload/route.ts`
- Modify: `apps/web/src/app/(app)/api/team/overview/route.ts`
- Modify: `apps/web/src/app/(app)/api/team/rankings/route.ts`
- Modify: `apps/web/src/lib/athlete-summary.ts`

**Context:** All routes currently import `import { supabase } from '@/lib/supabase.js'` which uses the service role key. Replace with the auth-aware server client. RLS will automatically filter data. The `athlete-summary.ts` needs to accept a supabase client as parameter instead of importing the old one.

**Pattern:** Every route handler changes from:

```typescript
import { supabase } from '@/lib/supabase.js';
```

To:

```typescript
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
```

And the body wraps with auth context extraction.

- [ ] **Step 1: Migrate athletes list + create route**

Replace `apps/web/src/app/(app)/api/athletes/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function GET() {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { data: athletes, error } = await auth.supabase
    .from('athletes')
    .select('*, teams(name)')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(athletes);
}

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  try {
    const body = await request.json();
    const { name, email, weight_kg, ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max, team_id } = body;

    if (!name || !team_id) {
      return NextResponse.json(
        { error: 'name and team_id are required' },
        { status: 400 },
      );
    }

    const { data: athlete, error } = await auth.supabase
      .from('athletes')
      .insert({
        name,
        email,
        weight_kg: weight_kg ?? 70,
        ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max,
        team_id,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(athlete, { status: 201 });
  } catch (err) {
    console.error('Create athlete error:', err);
    return NextResponse.json(
      { error: 'Failed to create athlete', details: String(err) },
      { status: 500 },
    );
  }
}
```

- [ ] **Step 2: Migrate athlete detail + update route**

Replace `apps/web/src/app/(app)/api/athletes/[id]/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const { data: athlete, error } = await auth.supabase
    .from('athletes')
    .select('*, teams(name)')
    .eq('id', id)
    .single();

  if (error || !athlete) {
    return NextResponse.json({ error: 'Athlete not found' }, { status: 404 });
  }

  const { data: activities } = await auth.supabase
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
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const body = await request.json();

  const allowed = ['name', 'email', 'weight_kg', 'ftp', 'cp', 'w_prime', 'max_hr', 'lthr', 'resting_hr', 'vo2max', 'avatar_url'];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = body[key];
  }

  const { data: athlete, error } = await auth.supabase
    .from('athletes')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(athlete);
}
```

- [ ] **Step 3: Migrate athlete activities route**

Replace `apps/web/src/app/(app)/api/athletes/[id]/activities/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)));
  const offset = (page - 1) * limit;

  const [activitiesResult, countResult] = await Promise.all([
    auth.supabase
      .from('activities')
      .select('id, sport, start_time, duration_secs, distance_km, source_filename, device_name')
      .eq('athlete_id', id)
      .order('start_time', { ascending: false })
      .range(offset, offset + limit - 1),
    auth.supabase
      .from('activities')
      .select('id', { count: 'exact', head: true })
      .eq('athlete_id', id),
  ]);

  const activities = activitiesResult.data ?? [];
  const total = countResult.count ?? 0;

  return NextResponse.json({
    activities,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
```

- [ ] **Step 4: Migrate activity detail route**

Replace `apps/web/src/app/(app)/api/activities/[id]/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const { data: activity, error } = await auth.supabase
    .from('activities')
    .select('*, athletes(name, weight_kg, ftp)')
    .eq('id', id)
    .single();

  if (error || !activity) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  const { data: sampleRow } = await auth.supabase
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

- [ ] **Step 5: Migrate athlete-summary utility**

Replace `apps/web/src/lib/athlete-summary.ts` — change it to accept a supabase client parameter:

```typescript
import type { SupabaseClient } from '@supabase/supabase-js';

export interface AthleteSummaryMetrics {
  lastActivityDate: string | null;
  lastActivitySport: string | null;
  ctl: number;
  atl: number;
  tsb: number;
  injuryRiskLevel: 'low' | 'moderate' | 'high' | 'very_high';
  acwr: number;
  monotony: number;
  weekSessionsDone: number;
  weekSessionsPlanned: number | null;
  redFlags: string[];
}

const CTL_TC = 42;
const ATL_TC = 7;

export async function refreshAthleteSummary(supabase: SupabaseClient, athleteId: string): Promise<AthleteSummaryMetrics> {
  const since = new Date();
  since.setDate(since.getDate() - 90);

  const { data: activities } = await supabase
    .from('activities')
    .select('start_time, sport, metrics')
    .eq('athlete_id', athleteId)
    .gte('start_time', since.toISOString())
    .order('start_time', { ascending: true });

  const rows = activities ?? [];

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dailyTSS = new Array(90).fill(0);

  for (const act of rows) {
    if (!act.metrics) continue;
    const m = act.metrics as Record<string, number>;
    const actDate = new Date(act.start_time);
    const dayIndex = Math.floor((actDate.getTime() - (today.getTime() - 89 * 86400000)) / 86400000);
    if (dayIndex >= 0 && dayIndex < 90) {
      dailyTSS[dayIndex] += m.tss ?? 0;
    }
  }

  let ctl = 0;
  let atl = 0;
  for (let i = 0; i < 90; i++) {
    ctl = ctl + (dailyTSS[i] - ctl) / CTL_TC;
    atl = atl + (dailyTSS[i] - atl) / ATL_TC;
  }
  const tsb = ctl - atl;

  const last7TSS = dailyTSS.slice(-7).reduce((a, b) => a + b, 0);
  const last28TSS = dailyTSS.slice(-28).reduce((a, b) => a + b, 0);
  const chronicWeekly = last28TSS / 4;
  const acwr = chronicWeekly > 0 ? Math.round((last7TSS / chronicWeekly) * 100) / 100 : 0;

  const last7 = dailyTSS.slice(-7);
  const mean7 = last7.reduce((a, b) => a + b, 0) / 7;
  const variance7 = last7.reduce((a, b) => a + (b - mean7) ** 2, 0) / 7;
  const stddev7 = Math.sqrt(variance7);
  const monotony = stddev7 > 0 ? Math.round((mean7 / stddev7) * 100) / 100 : 0;

  let injuryRiskLevel: AthleteSummaryMetrics['injuryRiskLevel'] = 'low';
  if (acwr > 1.5 || monotony > 2.0) injuryRiskLevel = 'very_high';
  else if (acwr > 1.3 || monotony > 1.5) injuryRiskLevel = 'high';
  else if (acwr > 1.1) injuryRiskLevel = 'moderate';

  const lastAct = rows.length > 0 ? rows[rows.length - 1] : null;

  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - mondayOffset);
  const weekSessionsDone = rows.filter(
    (a) => new Date(a.start_time) >= weekStart,
  ).length;

  const redFlags: string[] = [];
  if (lastAct?.metrics) {
    const lm = lastAct.metrics as Record<string, any>;
    if (lm.decoupling && Math.abs(lm.decoupling.decouplingPercent) > 10) {
      redFlags.push(`decoupling ${Math.round(lm.decoupling.decouplingPercent)}%`);
    }
  }
  if (monotony > 2.0) redFlags.push(`monotony ${monotony}`);
  if (acwr > 1.5) redFlags.push(`ACWR ${acwr}`);
  if (tsb < -30) redFlags.push(`TSB ${Math.round(tsb)}`);

  const summary: AthleteSummaryMetrics = {
    lastActivityDate: lastAct?.start_time ?? null,
    lastActivitySport: lastAct?.sport ?? null,
    ctl: Math.round(ctl * 10) / 10,
    atl: Math.round(atl * 10) / 10,
    tsb: Math.round(tsb * 10) / 10,
    injuryRiskLevel,
    acwr,
    monotony,
    weekSessionsDone,
    weekSessionsPlanned: null,
    redFlags,
  };

  await supabase
    .from('athletes')
    .update({ latest_metrics: summary })
    .eq('id', athleteId);

  return summary;
}
```

- [ ] **Step 6: Migrate upload route (uses admin for samples insert)**

Replace `apps/web/src/app/(app)/api/activities/upload/route.ts` with:

```typescript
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
```

- [ ] **Step 7: Migrate team overview route**

Replace `apps/web/src/app/(app)/api/team/overview/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET() {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { data: athletes, error } = await auth.supabase
    .from('athletes')
    .select('id, name, email, avatar_url, ftp, weight_kg, latest_metrics, is_coach')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const overview = (athletes ?? []).map((a) => {
    const metrics = a.latest_metrics as Record<string, any> | null;
    return {
      id: a.id,
      name: a.name,
      email: a.email,
      avatar: a.avatar_url,
      ftp: a.ftp,
      weightKg: a.weight_kg,
      isCoach: a.is_coach,
      lastActivityDate: metrics?.lastActivityDate ?? null,
      lastActivitySport: metrics?.lastActivitySport ?? null,
      ctl: metrics?.ctl ?? 0,
      atl: metrics?.atl ?? 0,
      tsb: metrics?.tsb ?? 0,
      injuryRiskLevel: metrics?.injuryRiskLevel ?? 'low',
      acwr: metrics?.acwr ?? 0,
      monotony: metrics?.monotony ?? 0,
      weekSessionsDone: metrics?.weekSessionsDone ?? 0,
      weekSessionsPlanned: metrics?.weekSessionsPlanned ?? null,
      redFlags: metrics?.redFlags ?? [],
    };
  });

  return NextResponse.json({ athletes: overview, count: overview.length });
}
```

- [ ] **Step 8: Migrate team rankings route**

Replace `apps/web/src/app/(app)/api/team/rankings/route.ts` with:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(request: Request) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const url = new URL(request.url);
  const metric = url.searchParams.get('metric') ?? 'tss';
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') ?? '30', 10)));

  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: athletes } = await auth.supabase
    .from('athletes')
    .select('id, name');

  const { data: activities } = await auth.supabase
    .from('activities')
    .select('athlete_id, metrics, duration_secs, distance_km')
    .gte('start_time', since.toISOString());

  const athleteMap = new Map((athletes ?? []).map((a) => [a.id, a.name]));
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
          const m = act.metrics as Record<string, number>;
          value += m.tss ?? 0;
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

- [ ] **Step 9: Delete old supabase.ts and verify build**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && rm -f src/lib/supabase.ts && npx tsc --noEmit --pretty 2>&1 | head -30
```

Expected: Zero TypeScript errors. All imports now point to the new clients.

- [ ] **Step 10: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/app/\(app\)/api/ apps/web/src/lib/athlete-summary.ts
git rm apps/web/src/lib/supabase.ts 2>/dev/null; true
git commit -m "feat: migrate all API routes to auth-aware server client with RLS"
```

---

## Task 8: Email Verification Banner

**Files:**
- Create: `apps/web/src/components/auth/EmailVerificationBanner.tsx`
- Modify: `apps/web/src/app/(app)/layout.tsx`

**Context:** Deferred email verification: user enters dashboard immediately after signup. A persistent banner encourages confirmation. The banner reads the athlete's `email_confirmed_at` from a server component and passes it down.

- [ ] **Step 1: Create the banner component**

Create `apps/web/src/components/auth/EmailVerificationBanner.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Props {
  email: string;
}

export default function EmailVerificationBanner({ email }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  if (dismissed) return null;

  async function handleResend() {
    setResending(true);
    const supabase = createClient();
    await supabase.auth.resend({
      type: 'signup',
      email,
    });
    setResending(false);
    setResent(true);
  }

  return (
    <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 flex items-center justify-between gap-4">
      <p className="text-sm text-amber-200">
        Confirma tu email para desbloquear todas las funciones.
        {resent ? (
          <span className="ml-2 text-green-400">Email reenviado</span>
        ) : (
          <button
            onClick={handleResend}
            disabled={resending}
            className="ml-2 text-accent hover:text-accent/80 transition-colors underline underline-offset-2 cursor-pointer"
          >
            {resending ? 'Enviando...' : 'Reenviar email'}
          </button>
        )}
      </p>
      <button
        onClick={() => setDismissed(true)}
        className="text-text-3 hover:text-text-1 transition-colors shrink-0 cursor-pointer"
        aria-label="Cerrar"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M1 1l12 12M13 1L1 13"/>
        </svg>
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Update app layout to show banner**

Replace `apps/web/src/app/(app)/layout.tsx` with:

```typescript
import ClientProviders from '../providers';
import { createServer } from '@/lib/supabase/server';
import EmailVerificationBanner from '@/components/auth/EmailVerificationBanner';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();

  let showBanner = false;
  let userEmail = '';

  if (user) {
    const { data: athlete } = await supabase
      .from('athletes')
      .select('email_confirmed_at, email')
      .eq('auth_id', user.id)
      .single();

    if (athlete && !athlete.email_confirmed_at) {
      showBanner = true;
      userEmail = athlete.email ?? user.email ?? '';
    }
  }

  return (
    <>
      {showBanner && <EmailVerificationBanner email={userEmail} />}
      <ClientProviders>{children}</ClientProviders>
    </>
  );
}
```

- [ ] **Step 3: Verify compile**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep -i "banner\|layout" | head -10
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/components/auth/EmailVerificationBanner.tsx apps/web/src/app/\(app\)/layout.tsx
git commit -m "feat: add deferred email verification banner in app layout"
```

---

## Task 9: Navbar User Menu + Logout

**Files:**
- Modify: `apps/web/src/components/layout/Navbar.tsx`
- Modify: `apps/web/src/app/providers.tsx`

**Context:** The navbar currently has mode toggle and theme toggle. Add a user avatar/initial + dropdown with logout. The providers component needs to receive user info from the server layout.

- [ ] **Step 1: Update providers to accept user prop**

Replace `apps/web/src/app/providers.tsx` with:

```typescript
'use client';

import { ModeProvider } from '@/lib/hooks/useMode';
import Navbar from '@/components/layout/Navbar';

interface Props {
  children: React.ReactNode;
  userName?: string;
}

export default function ClientProviders({ children, userName }: Props) {
  return (
    <ModeProvider>
      <Navbar userName={userName} />
      <main className="flex-1">
        {children}
      </main>
    </ModeProvider>
  );
}
```

- [ ] **Step 2: Pass user name from app layout**

Update `apps/web/src/app/(app)/layout.tsx` — in the `ClientProviders` call, pass the user name. Modify the return to:

```typescript
  // Inside the existing AppLayout function, after the banner logic:
  const userName = user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? undefined;

  return (
    <>
      {showBanner && <EmailVerificationBanner email={userEmail} />}
      <ClientProviders userName={userName}>{children}</ClientProviders>
    </>
  );
```

- [ ] **Step 3: Add logout + user initial to Navbar**

Replace `apps/web/src/components/layout/Navbar.tsx` with:

```typescript
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMode } from '@/lib/hooks/useMode';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
  { href: '/dashboard', label: 'Equipo' },
  { href: '/activity/demo-1', label: 'Actividad' },
  { href: '/settings', label: 'Ajustes' },
];

export default function Navbar({ userName }: { userName?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, theme, toggleMode, toggleTheme } = useMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  const initial = userName?.[0]?.toUpperCase() ?? '?';

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border-1 bg-surface-0/90 backdrop-blur-xl backdrop-saturate-150">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-12 flex items-center justify-between">
          {/* Wordmark */}
          <Link href="/dashboard" className="flex items-center gap-3 group min-h-[44px] cursor-pointer">
            <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-text-1 group-hover:text-accent transition-colors duration-200">
              Tibu
            </span>
            <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-accent">
              AI
            </span>
          </Link>

          {/* Center nav — desktop */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map(item => {
              const active = pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/').slice(0, 2).join('/')));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3 min-h-[44px] flex items-center text-[11px] tracking-[0.08em] uppercase font-medium transition-colors duration-200 cursor-pointer ${
                    active ? 'text-text-1' : 'text-text-3 hover:text-text-2'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-3 right-3 h-px bg-accent"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1">
            {/* Mode switch */}
            <button
              onClick={toggleMode}
              className="min-w-[44px] min-h-[44px] px-2 flex items-center justify-center cursor-pointer text-[10px] tracking-[0.1em] uppercase font-medium text-text-3 hover:text-text-1 transition-colors duration-200"
            >
              {mode === 'athlete' ? (
                <span>Atleta<span className="text-text-4 mx-1">/</span><span className="text-text-4">Coach</span></span>
              ) : (
                <span><span className="text-text-4">Atleta</span><span className="text-text-4 mx-1">/</span>Coach</span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="w-[44px] h-[44px] flex items-center justify-center cursor-pointer text-text-3 hover:text-text-1 transition-colors duration-200"
              aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                {theme === 'dark' ? (
                  <circle cx="7" cy="7" r="3.5" />
                ) : (
                  <path d="M7 0a7 7 0 100 14A5.83 5.83 0 017 0z" />
                )}
              </svg>
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-accent/30 transition-colors"
                aria-label="Menu de usuario"
              >
                {initial}
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.1 }}
                    className="absolute right-0 top-10 w-48 bg-surface-1 border border-border-1 rounded-lg shadow-xl py-1 z-50"
                  >
                    {userName && (
                      <div className="px-3 py-2 border-b border-border-1">
                        <p className="text-xs font-medium text-text-1 truncate">{userName}</p>
                      </div>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-sm text-text-2 hover:bg-surface-0/50 hover:text-text-1 transition-colors cursor-pointer"
                    >
                      Cerrar sesion
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="sm:hidden w-[44px] h-[44px] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              aria-label="Menu"
              aria-expanded={mobileOpen}
            >
              <span className={`block w-4 h-px bg-text-2 transition-transform duration-200 ${mobileOpen ? 'rotate-45 translate-y-[4px]' : ''}`} />
              <span className={`block w-4 h-px bg-text-2 transition-transform duration-200 ${mobileOpen ? '-rotate-45 -translate-y-[2px]' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="sm:hidden fixed inset-x-0 top-12 z-40 bg-surface-0/95 backdrop-blur-xl border-b border-border-1"
          >
            <nav className="max-w-[1400px] mx-auto px-5 py-3 flex flex-col gap-1">
              {navItems.map(item => {
                const active = pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/').slice(0, 2).join('/')));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`min-h-[44px] flex items-center px-3 rounded-lg text-[12px] tracking-[0.06em] uppercase font-medium cursor-pointer transition-colors duration-200 ${
                      active ? 'text-text-1 bg-surface-1' : 'text-text-3 hover:bg-surface-1/50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

- [ ] **Step 4: Verify compile**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | head -10
```

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/components/layout/Navbar.tsx apps/web/src/app/providers.tsx apps/web/src/app/\(app\)/layout.tsx
git commit -m "feat: add user menu with logout to navbar"
```

---

## Task 10: Supabase Config Updates

**Files:**
- Modify: `supabase/config.toml`

**Context:** Update password requirements, enable Google OAuth provider, tighten rate limits. Google OAuth won't work without credentials, but the config will be ready.

- [ ] **Step 1: Update config.toml**

Make these changes to `supabase/config.toml`:

1. Change `minimum_password_length = 6` to `minimum_password_length = 8`
2. Change `password_requirements = ""` to `password_requirements = "letters_digits"`
3. Change `secure_password_change = false` to `secure_password_change = true`
4. Change `sign_in_sign_ups = 30` to `sign_in_sign_ups = 10`
5. Update `additional_redirect_urls` to include callback URLs:
   ```toml
   additional_redirect_urls = ["http://127.0.0.1:3000/auth/callback", "http://127.0.0.1:3000/reset-password"]
   ```
6. Enable Google OAuth — find the `[auth.external.apple]` section and add BEFORE it:
   ```toml
   [auth.external.google]
   enabled = true
   client_id = "env(GOOGLE_CLIENT_ID)"
   secret = "env(GOOGLE_CLIENT_SECRET)"
   redirect_uri = ""
   skip_nonce_check = true
   ```

- [ ] **Step 2: Add Google env var placeholders to .env.local**

Append to `apps/web/.env.local`:

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

- [ ] **Step 3: Verify supabase config**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase start 2>&1 | tail -5
```

Expected: Supabase starts without config errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add supabase/config.toml
git commit -m "feat: update supabase config — stricter passwords, Google OAuth, tighter rate limits"
```

---

## Summary — Execution Order

| Group | Tasks | Can Parallelize |
|-------|-------|-----------------|
| A | 1, 2, 10 | Yes — all independent |
| B | 3 (needs 1) → then 4, 5, 6, 8, 9 in parallel | 4, 5, 6, 8, 9 can run after 3 |
| C | 7 (needs 3 + 4) | Sequential after B |

**Total tasks:** 10
**Critical path:** Task 1 → Task 3 → Task 4 → Task 7
