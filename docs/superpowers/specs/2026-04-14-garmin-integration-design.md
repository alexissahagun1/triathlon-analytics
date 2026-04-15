# Garmin Connect Integration — Design Spec

**Date:** 2026-04-14
**Status:** Draft
**Scope:** Garmin account linking, activity sync (on-demand + cron), FIT download pipeline

---

## 1. Requirements

- **Unofficial API** via `python-garminconnect` — Garmin official API registration is currently broken
- **Credential flow** — athlete enters Garmin email/password in TibuAI, server-side login, only tokens persisted (credentials never stored)
- **MFA support** — interactive first login, then token-based
- **On-demand sync** — athlete clicks "Sincronizar" button
- **Periodic sync** — cron every 4 hours for all connected athletes
- **FIT pipeline** — download FIT → parse with `@triathlon/engine` → store in DB
- **Deployment** — Vercel Services (FastAPI Python + Next.js under same domain, free Hobby plan)
- **Scalable** — stateless Python service, can migrate to AWS Lambda later

## 2. Architecture

```
Browser                  Vercel (same domain)
───────                  ────────────────────
Settings UI  ──POST──→  /api/garmin/connect     (Next.js Route Handler)
                              │
                              │ HTTP
                              ▼
                         /server/garmin/login     (Python FastAPI)
                              │
                              │ python-garminconnect
                              ▼
                         Garmin Connect SSO
                              │
                              │ tokens
                              ▼
                         /server/garmin/sync      (Python FastAPI)
                              │
                              │ FIT bytes (base64)
                              ▼
                         /api/garmin/sync          (Next.js Route Handler)
                              │
                              │ parseFitFile() + analyzeActivity()
                              ▼
                         Supabase (activities + activity_samples)
```

### Two services on Vercel:

| Service | Entrypoint | Route prefix | Runtime |
|---------|-----------|--------------|---------|
| **web** | `apps/web` | `/` | Node.js (Next.js) |
| **backend** | `services/garmin/main.py` | `/server` | Python 3.12 |

Configured via `vercel.json` at repo root using `experimentalServices`.

## 3. Python Service (FastAPI)

### Endpoints

**POST /server/garmin/login**
```
Request:  { email: string, password: string, mfa_code?: string }
Response: { tokens: string (serialized JSON), athlete_name: string }
       or { mfa_required: true, mfa_session: string }
Error:    { error: string, code: "invalid_credentials" | "rate_limited" | "mfa_required" }
```

Flow:
1. Create `Garmin(email, password)` instance
2. Call `garmin.login()` — uses 5-strategy cascade
3. If MFA required → return `mfa_required` response
4. If MFA code provided → `garmin.login(prompt_mfa=lambda: mfa_code)`
5. On success → serialize tokens via `garmin.client.dump()` to memory (not disk)
6. Return serialized tokens as JSON string

**POST /server/garmin/sync**
```
Request:  { tokens: string, since_date?: string, known_ids?: string[] }
Response: { 
  activities: [{ 
    garmin_id: string, 
    sport: string, 
    start_time: string,
    fit_base64: string   // ZIP containing FIT, base64 encoded
  }],
  new_tokens?: string    // if refreshed during sync
}
```

Flow:
1. Load tokens from request body
2. Call `garmin.get_activities_by_date(since, today)`
3. Filter out `known_ids` (already synced)
4. For each new activity (max 3 per invocation to stay within timeout):
   - `garmin.download_activity(id, dl_fmt=ORIGINAL)` → ZIP bytes
   - Base64 encode
5. If tokens refreshed, include `new_tokens`
6. Return activities array

**POST /server/garmin/refresh**
```
Request:  { tokens: string }
Response: { tokens: string, valid: boolean }
```

Simple token refresh. Called by cron before sync to avoid expired tokens.

**GET /server/health**
```
Response: { ok: true, version: "0.1.0" }
```

### Dependencies (`services/garmin/requirements.txt`)
```
fastapi>=0.115.0
uvicorn>=0.30.0
garminconnect>=0.3.2
```

Note: No `curl_cffi` initially — use plain requests (strategy 2). Add curl_cffi later if rate limiting becomes an issue.

### Security
- The Python service validates a shared secret (`GARMIN_SERVICE_SECRET` env var) on every request via `X-Service-Key` header
- No direct public access — Next.js Route Handlers are the only callers
- Tokens are opaque blobs passed through; Python service is stateless

## 4. Next.js Route Handlers

### POST /api/garmin/connect

```
Request:  { email: string, password: string, mfa_code?: string }
Response: { connected: true, garmin_name: string }
       or { mfa_required: true }
```

Flow:
1. `getAuthContext()` — verify user is authenticated
2. Call Python `POST /server/garmin/login`
3. If `mfa_required` → return to client for MFA input
4. On success → encrypt tokens → store in `athlete_secrets.garmin_tokens`
5. Store garmin email in `athlete_secrets.garmin_email`
6. Return success

### POST /api/garmin/sync

```
Request:  {} (uses authenticated user's stored tokens)
Response: { synced: number, activities: [{ id, sport, startTime }] }
```

Flow:
1. `getAuthContext()` — get athleteId
2. Read tokens from `athlete_secrets`
3. Read known garmin IDs: `SELECT garmin_activity_id FROM activities WHERE athlete_id = ? AND garmin_activity_id IS NOT NULL`
4. Call Python `POST /server/garmin/sync` with tokens + known_ids
5. For each returned activity:
   a. Base64 decode → unzip → extract .FIT buffer
   b. `parseFitFile(fitBuffer)` → Activity object
   c. `analyzeActivity(activity, athleteConfig)` → metrics
   d. INSERT into `activities` with `garmin_activity_id` for dedup
   e. INSERT into `activity_samples`
6. If `new_tokens` returned → update `athlete_secrets`
7. Update `athlete_secrets.garmin_last_sync = now()`
8. `refreshAthleteSummary(supabase, athleteId)`
9. Return synced count + activity summaries

### POST /api/garmin/disconnect

```
Request:  {}
Response: { disconnected: true }
```

Flow:
1. `getAuthContext()` — get athleteId
2. UPDATE `athlete_secrets` SET `garmin_tokens = NULL, garmin_email = NULL, garmin_last_sync = NULL`
3. Return success (existing synced activities remain)

### GET /api/garmin/cron

Protected by `CRON_SECRET` header (Vercel Cron).

Flow:
1. Query all athletes with `garmin_tokens IS NOT NULL`
2. For each athlete (stagger 5s between each):
   a. Refresh tokens via Python `/server/garmin/refresh`
   b. If valid → call sync flow (same as POST /api/garmin/sync logic)
   c. If invalid → mark as disconnected, skip
   d. Log result
3. Return summary

Configured in `vercel.json`:
```json
{
  "crons": [{ "path": "/api/garmin/cron", "schedule": "0 */4 * * *" }]
}
```

## 5. Database Changes

```sql
-- Migration: 004_garmin_sync.sql

-- Track Garmin connection metadata
ALTER TABLE athlete_secrets ADD COLUMN IF NOT EXISTS garmin_email text;
ALTER TABLE athlete_secrets ADD COLUMN IF NOT EXISTS garmin_last_sync timestamptz;

-- Dedup: track which activities came from Garmin
ALTER TABLE activities ADD COLUMN garmin_activity_id text;
CREATE UNIQUE INDEX idx_activities_garmin_id 
  ON activities(garmin_activity_id) 
  WHERE garmin_activity_id IS NOT NULL;

-- Also need INSERT policy on athlete_secrets for initial Garmin connect
-- (current schema only has SELECT and UPDATE)
CREATE POLICY "secrets_insert" ON athlete_secrets FOR INSERT TO authenticated
  WITH CHECK (athlete_id = (SELECT public.get_my_athlete_id()));
```

Note: The `secrets_insert` policy may already exist from the auth migration. If so, this is a no-op.

## 6. Vercel Configuration

### vercel.json (repo root — NEW file)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "experimentalServices": {
    "web": {
      "entrypoint": "apps/web"
    },
    "backend": {
      "entrypoint": "services/garmin/main.py"
    }
  },
  "crons": [
    { "path": "/api/garmin/cron", "schedule": "0 */4 * * *" }
  ]
}
```

### Vercel Dashboard changes:
- Root Directory: change from `apps/web` to repo root (or leave and adjust paths)
- Framework: set to "Services" if using experimentalServices
- Environment variables: add `GARMIN_SERVICE_SECRET` (shared secret between services)

### Local development:
- Next.js: `npm run dev` (port 3000)
- Python: `cd services/garmin && uvicorn main:app --port 8000`
- Next.js rewrites `/server/*` to `localhost:8000/server/*` in dev mode

## 7. UI Components

### GarminConnect component (`apps/web/src/components/settings/GarminConnect.tsx`)

States:
1. **Not connected** — "Conectar Garmin" button → opens modal with email/password form
2. **MFA required** — MFA code input field
3. **Connected** — Shows garmin email, last sync date, "Sincronizar" button, "Desconectar" link
4. **Syncing** — Loading spinner with progress ("Descargando 2 de 5 actividades...")
5. **Error** — Error message with retry option

Renders in the Settings page (`/settings`).

### Settings page update

Add GarminConnect component to the existing settings page.

## 8. FIT Processing Pipeline

```
ZIP bytes (from Garmin) 
  → unzip (JSZip)
  → extract .FIT file
  → ArrayBuffer
  → parseFitFile() (@triathlon/engine)
  → Activity object
  → analyzeActivity(activity, athleteConfig) (@triathlon/engine)
  → ActivityMetrics
  → INSERT activities + activity_samples (Supabase)
  → refreshAthleteSummary()
```

The 4.5MB Vercel response body limit means each sync call returns max ~3 activities (FIT files are typically 200KB-1.5MB each, base64 adds 33%).

## 9. Error Handling

| Error | Source | Handling |
|-------|--------|----------|
| Invalid credentials | Python login | Return clear message, don't store anything |
| MFA required | Python login | Return mfa_required, UI shows code input |
| Rate limited (429) | Python login/sync | Return rate_limited with retry-after hint |
| Token expired + refresh fails | Python sync | Mark as disconnected, notify user |
| Garmin auth broken (lib update needed) | Python any | Log error, return service_unavailable |
| FIT parse fails | Next.js sync | Skip activity, log error, continue with others |
| Timeout (>300s) | Vercel | Sync fewer activities per invocation |

## 10. Files to Create/Modify

### New Files
```
services/garmin/                    # Python FastAPI service
  main.py                           # FastAPI app with all endpoints
  requirements.txt                  # garminconnect, fastapi, uvicorn
  
vercel.json                         # Services config + cron (repo root)

supabase/migrations/004_garmin_sync.sql

apps/web/src/app/(app)/api/garmin/
  connect/route.ts                  # POST — login + store tokens
  sync/route.ts                     # POST — on-demand sync
  disconnect/route.ts               # POST — remove tokens
  cron/route.ts                     # GET — periodic sync

apps/web/src/components/settings/
  GarminConnect.tsx                  # Connect/disconnect/sync UI
```

### Modified Files
```
apps/web/next.config.ts             # Add rewrites for local dev
apps/web/src/app/(app)/settings/page.tsx  # Add GarminConnect component
apps/web/package.json               # Add jszip dependency
```

### Deleted Files
```
apps/web/src/app/(app)/api/auth/garmin/[...garmin]/route.ts  # Replace old stub
```

## 11. Environment Variables

```
GARMIN_SERVICE_SECRET=<random-secret>   # Shared auth between services
CRON_SECRET=<vercel-cron-secret>        # Vercel Cron authentication
```
