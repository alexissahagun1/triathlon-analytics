# Supabase Auth — Design Spec

**Date:** 2026-04-14
**Status:** Draft
**Scope:** Authentication, authorization (RLS), session management, auth UI

---

## 1. Requirements

- **Open registration** — anyone can sign up as an individual athlete
- **Auth methods** — email/password + Google OAuth (prepared for Apple later)
- **Auto-create athlete** — 1:1 mapping: signup triggers athlete record creation
- **Deferred email verification** — user enters dashboard immediately; persistent banner until confirmed; blocks: create team, invite members
- **Team optional** — athletes start teamless; can create or join a team later
- **Production quality** — not MVP; secure, polished, complete

## 2. Architecture — Supabase SSR Pattern

### 2.1 Three Clients

| Client | File | Key | Context |
|--------|------|-----|---------|
| **Browser** | `lib/supabase/client.ts` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `'use client'` components, auth flows |
| **Server** | `lib/supabase/server.ts` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` + cookies | Server Components, Route Handlers, Server Actions |
| **Admin** | `lib/supabase/admin.ts` | `SUPABASE_SERVICE_ROLE_KEY` | Server-only; bypasses RLS for admin ops |

**Package:** Install `@supabase/ssr` (official Next.js App Router integration).

**Delete:** `lib/supabase.ts` (current single client using service role key — security vulnerability).

### 2.2 Cookie Strategy

`@supabase/ssr` handles cookie chunking automatically. The server client reads/writes cookies via `next/headers`. The middleware refreshes the session token on every request.

### 2.3 Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL        # Already exists
NEXT_PUBLIC_SUPABASE_ANON_KEY   # Already in .env.local, needs to be used
SUPABASE_SERVICE_ROLE_KEY       # Already exists, move to admin-only usage
```

No new env vars needed.

## 3. Database Migration

### 3.1 Schema Changes

```sql
-- 1. Make team_id nullable (athletes start teamless)
ALTER TABLE athletes ALTER COLUMN team_id DROP NOT NULL;

-- 2. Add auth link column
ALTER TABLE athletes ADD COLUMN auth_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX athletes_auth_id_idx ON athletes (auth_id);

-- 3. Add email_confirmed_at cache (avoids auth.users lookup in app code)
ALTER TABLE athletes ADD COLUMN email_confirmed_at timestamptz;

-- 4. Move garmin_tokens to separate table (sensitive, should not leak via team RLS)
CREATE TABLE athlete_secrets (
  athlete_id uuid PRIMARY KEY REFERENCES athletes(id) ON DELETE CASCADE,
  garmin_tokens jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE athletes DROP COLUMN garmin_tokens;
ALTER TABLE athletes DROP COLUMN garmin_connected;
-- garmin_connected can be derived: EXISTS in athlete_secrets with non-null garmin_tokens
```

### 3.2 Helper Functions (RLS Performance)

Following Supabase best practice: wrap `auth.uid()` in `(SELECT ...)` so it evaluates once, not per-row.

```sql
-- Get current user's athlete ID (cached per query)
CREATE OR REPLACE FUNCTION public.get_my_athlete_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT id FROM public.athletes
  WHERE auth_id = (SELECT auth.uid())
$$;

-- Get current user's team ID (cached per query)
CREATE OR REPLACE FUNCTION public.get_my_team_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT team_id FROM public.athletes
  WHERE auth_id = (SELECT auth.uid())
$$;

-- Is current user a coach in the given team?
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

-- Is current user's email confirmed?
CREATE OR REPLACE FUNCTION public.is_email_confirmed()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT email_confirmed_at IS NOT NULL
  FROM public.athletes
  WHERE auth_id = (SELECT auth.uid())
$$;
```

### 3.3 Trigger — Auto-Create Athlete on Signup

```sql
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
```

**ON CONFLICT (email):** Handles seed data migration. If `Muru` signs up with `muru@tibuai.dev`, the existing athlete record is linked to the new auth user instead of creating a duplicate.

### 3.4 Trigger — Sync Email Confirmation

```sql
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
```

### 3.5 RLS Policies

**Drop all existing open policies first:**

```sql
DROP POLICY "Open read" ON teams;
DROP POLICY "Open read" ON athletes;
DROP POLICY "Open read" ON activities;
DROP POLICY "Open read" ON activity_samples;
DROP POLICY "Open write" ON teams;
DROP POLICY "Open write" ON athletes;
DROP POLICY "Open write" ON activities;
DROP POLICY "Open write" ON activity_samples;
```

**teams:**

```sql
-- Anyone authenticated can see their own team
CREATE POLICY "team_select" ON teams FOR SELECT TO authenticated
  USING (id = (SELECT public.get_my_team_id()));

-- Verified users can create a team
CREATE POLICY "team_insert" ON teams FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_email_confirmed()));

-- Only coach can update team
CREATE POLICY "team_update" ON teams FOR UPDATE TO authenticated
  USING ((SELECT public.is_coach_of(id)));
```

**athletes:**

```sql
-- See yourself + teammates
CREATE POLICY "athlete_select" ON athletes FOR SELECT TO authenticated
  USING (
    auth_id = (SELECT auth.uid())
    OR (team_id IS NOT NULL AND team_id = (SELECT public.get_my_team_id()))
  );

-- Update only yourself
CREATE POLICY "athlete_update" ON athletes FOR UPDATE TO authenticated
  USING (auth_id = (SELECT auth.uid()))
  WITH CHECK (auth_id = (SELECT auth.uid()));

-- No direct INSERT/DELETE by users (handled by trigger)
```

**activities:**

```sql
-- See own + teammate activities
CREATE POLICY "activity_select" ON activities FOR SELECT TO authenticated
  USING (
    athlete_id = (SELECT public.get_my_athlete_id())
    OR athlete_id IN (
      SELECT id FROM public.athletes
      WHERE team_id IS NOT NULL AND team_id = (SELECT public.get_my_team_id())
    )
  );

-- Insert only for yourself
CREATE POLICY "activity_insert" ON activities FOR INSERT TO authenticated
  WITH CHECK (athlete_id = (SELECT public.get_my_athlete_id()));

-- Update/delete only your own
CREATE POLICY "activity_update" ON activities FOR UPDATE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "activity_delete" ON activities FOR DELETE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));
```

**activity_samples:**

```sql
-- Follow activities visibility (JOIN through activities table)
CREATE POLICY "samples_select" ON activity_samples FOR SELECT TO authenticated
  USING (
    activity_id IN (SELECT id FROM public.activities)
    -- ↑ RLS on activities filters this automatically
  );

-- Insert only for your activities
CREATE POLICY "samples_insert" ON activity_samples FOR INSERT TO authenticated
  WITH CHECK (
    activity_id IN (
      SELECT id FROM public.activities
      WHERE athlete_id = (SELECT public.get_my_athlete_id())
    )
  );

-- Delete only your samples
CREATE POLICY "samples_delete" ON activity_samples FOR DELETE TO authenticated
  USING (
    activity_id IN (
      SELECT id FROM public.activities
      WHERE athlete_id = (SELECT public.get_my_athlete_id())
    )
  );
```

**athlete_secrets:**

```sql
ALTER TABLE athlete_secrets ENABLE ROW LEVEL SECURITY;

-- Only the athlete themselves
CREATE POLICY "secrets_select" ON athlete_secrets FOR SELECT TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));

CREATE POLICY "secrets_update" ON athlete_secrets FOR UPDATE TO authenticated
  USING (athlete_id = (SELECT public.get_my_athlete_id()));
```

## 4. Middleware — Route Protection

```
Path                    Auth Required    Behavior
─────────────────────   ─────────────    ──────────────────────────────────
/                       No               Landing page (public)
/login                  No               Redirect to /dashboard if session
/signup                 No               Redirect to /dashboard if session
/forgot-password        No               Public
/auth/callback          No               OAuth code exchange handler
/auth/confirm           No               Email confirmation handler
/(app)/**               Yes              Redirect to /login if no session
/api/**                 Yes              Return 401 if no session
```

**Implementation:** Uses `supabase.auth.getUser()` (server-side validation against Supabase Auth, not just JWT decode). Refreshes session cookie on every request.

**CSRF protection for Route Handlers:** Validate `Origin` header on all mutating requests (POST/PATCH/DELETE) — reject if origin doesn't match `NEXT_PUBLIC_SUPABASE_URL` or the app's domain.

## 5. Auth Pages — Route Group `(auth)`

New route group `(auth)` with minimal layout (no navbar, centered card, TibuAI logo).

### 5.1 Pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/login` | `LoginForm` | Email/password fields + "Continuar con Google" + link to signup + link to forgot-password |
| `/signup` | `SignupForm` | Name + email/password + "Continuar con Google" + link to login |
| `/forgot-password` | `ForgotPasswordForm` | Email field + submit → sends reset email |
| `/reset-password` | `ResetPasswordForm` | New password + confirm → updates password (from email link token) |
| `/auth/callback` | Route Handler | Exchanges OAuth `code` for session (server-side) |
| `/auth/confirm` | Route Handler | Handles email confirmation `token_hash` + `type` |

### 5.2 Auth Flow Details

**Email/Password Signup:**
1. User submits name + email + password
2. `supabase.auth.signUp({ email, password, options: { data: { full_name } } })`
3. Trigger creates athlete record
4. User redirected to `/dashboard` immediately
5. Supabase sends confirmation email (deferred verification)
6. Banner shown until confirmed

**Google OAuth:**
1. User clicks "Continuar con Google"
2. `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback' } })`
3. User completes Google consent
4. Redirected to `/auth/callback?code=...`
5. Server exchanges code for session
6. Trigger creates/links athlete record
7. Redirect to `/dashboard`

**Password Reset:**
1. User submits email on `/forgot-password`
2. `supabase.auth.resetPasswordForEmail(email, { redirectTo: '/reset-password' })`
3. User clicks email link → lands on `/reset-password` with token
4. Submits new password
5. `supabase.auth.updateUser({ password })`

### 5.3 Error Handling

Every auth form handles these states with clear, specific messages:
- Email already registered → "Ya existe una cuenta con este email. ¿Quieres iniciar sesión?"
- Invalid credentials → "Email o contraseña incorrectos"
- Weak password → "La contraseña debe tener al menos 8 caracteres"
- Rate limited → "Demasiados intentos. Intenta de nuevo en X minutos"
- OAuth cancelled → "Inicio de sesión cancelado"
- Network error → "Error de conexión. Verifica tu internet"
- Generic server error → "Algo salió mal. Intenta de nuevo"

Loading states on all buttons. Disabled state while submitting.

### 5.4 Design

- Full-screen centered card with frosted glass effect
- TibuAI logo at top
- Subtle background matching landing page aesthetic
- Responsive: card fills screen on mobile
- Smooth transitions between forms (not page reloads — use client-side navigation)
- Google button follows Google branding guidelines
- Password visibility toggle
- Form validation on blur + on submit

## 6. Email Verification Banner

`EmailVerificationBanner` component in `(app)/layout.tsx`:

- **Condition:** `athlete.email_confirmed_at IS NULL`
- **Appearance:** Sticky top banner, warm amber color, dismissible per session but reappears next visit
- **Copy:** "Confirma tu email para desbloquear todas las funciones" + "Reenviar email" button
- **Blocks (enforced in both UI and RLS):**
  - Creating a team
  - Inviting team members
- **Allows:** Everything else (upload activities, view dashboard, edit profile, join team)

## 7. Session & Logout

- **Session duration:** Controlled by Supabase JWT expiry (1 hour) + refresh token rotation (already configured in config.toml)
- **Logout:** `supabase.auth.signOut()` → clear cookies → redirect to `/`
- **Logout button:** In the app navbar (user avatar dropdown or settings area)
- **Session refresh:** Middleware refreshes on every request via `getUser()`

## 8. API Route Migration

### 8.1 Auth Wrapper Utility

```typescript
// lib/supabase/auth.ts
// Extracts authenticated user + athlete from request
// Returns { supabase, user, athlete } or throws/returns 401
// Used by all Route Handlers to avoid repetition
```

### 8.2 Migration Pattern

All existing Route Handlers change from:
```typescript
import { supabase } from '@/lib/supabase'; // service key ❌
```
To:
```typescript
import { createServerClient } from '@/lib/supabase/server'; // user session ✅
```

RLS automatically filters queries. No manual `WHERE athlete_id = ...` needed for reads — the policies handle it.

**Exception:** The upload route (`/api/activities/upload`) may need admin client for inserting activity_samples if the insert policy is complex. Evaluate during implementation.

## 9. Supabase Config Changes

### 9.1 config.toml Updates

```toml
[auth]
minimum_password_length = 8  # Up from 6
password_requirements = "letters_digits"  # Require letters + digits

[auth.email]
enable_confirmations = false  # Keep false for deferred verification
secure_password_change = true  # Require recent auth for password changes

[auth.external.google]
enabled = true
client_id = "env(GOOGLE_CLIENT_ID)"
secret = "env(GOOGLE_CLIENT_SECRET)"
redirect_uri = ""
skip_nonce_check = true  # Required for local dev

[auth.rate_limit]
sign_in_sign_ups = 10  # Down from 30 — tighter for production
```

### 9.2 Additional Redirect URLs

```toml
additional_redirect_urls = [
  "http://127.0.0.1:3000/auth/callback",
  "http://127.0.0.1:3000/reset-password"
]
```

## 10. Testing Strategy

### 10.1 RLS Policy Tests (SQL)

Test queries that verify:
- User A cannot see User B's activities (different teams)
- User A CAN see teammate's activities (same team)
- User A cannot update teammate's profile
- Unverified user cannot create team (policy-level enforcement)
- User without athlete record gets zero results (not errors)

### 10.2 Auth Flow Tests

Manual test plan (or Playwright e2e):
- Signup → lands on dashboard → athlete created
- Login → correct redirect
- Google OAuth → callback → session created
- Logout → redirect to landing → cannot access dashboard
- Existing seed user signup → links to existing athlete (ON CONFLICT)
- Password reset flow end-to-end

## 11. Files to Create/Modify

### New Files
```
apps/web/src/lib/supabase/client.ts      # Browser client
apps/web/src/lib/supabase/server.ts      # Server client
apps/web/src/lib/supabase/admin.ts       # Admin client (service role)
apps/web/src/lib/supabase/auth.ts        # withAuth() wrapper for Route Handlers
apps/web/src/middleware.ts               # Route protection + session refresh
apps/web/src/app/(auth)/layout.tsx       # Minimal auth layout
apps/web/src/app/(auth)/login/page.tsx
apps/web/src/app/(auth)/signup/page.tsx
apps/web/src/app/(auth)/forgot-password/page.tsx
apps/web/src/app/(auth)/reset-password/page.tsx
apps/web/src/app/auth/callback/route.ts  # OAuth code exchange
apps/web/src/app/auth/confirm/route.ts   # Email confirmation
apps/web/src/components/auth/LoginForm.tsx
apps/web/src/components/auth/SignupForm.tsx
apps/web/src/components/auth/ForgotPasswordForm.tsx
apps/web/src/components/auth/ResetPasswordForm.tsx
apps/web/src/components/auth/OAuthButton.tsx
apps/web/src/components/auth/EmailVerificationBanner.tsx
supabase/migrations/002_auth_system.sql  # All schema changes + RLS
```

### Modified Files
```
apps/web/src/app/(app)/layout.tsx        # Add EmailVerificationBanner
apps/web/src/app/(app)/api/*/route.ts    # Migrate all to server client + withAuth()
apps/web/package.json                    # Add @supabase/ssr
supabase/config.toml                     # Google OAuth + password config
apps/web/.env.local                      # Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
```

### Deleted Files
```
apps/web/src/lib/supabase.ts             # Replace with three-client pattern
```
