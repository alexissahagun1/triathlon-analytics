# Garmin Connect Integration — Design Spec (v2)

**Date:** 2026-04-14
**Status:** Draft (revised after code review)
**Scope:** Garmin account linking, activity sync (on-demand + daily cron), FIT download pipeline

---

## 1. Requirements

- **Unofficial API** via `python-garminconnect` — Garmin official API registration is currently broken
- **Credential flow** — athlete enters Garmin email/password, server-side login, only tokens persisted (credentials never stored). Explicit consent disclaimer in UI.
- **Token encryption** — AES-256-GCM before storing in DB
- **MFA support** — interactive first login, then token-based
- **On-demand sync** — athlete clicks "Sincronizar" (primary mechanism)
- **Daily cron** — once per day at 6am UTC (Hobby plan limit: 1 cron/day)
- **First sync backfill** — on connect, queue sync of last 30 days of activities
- **FIT pipeline** — download FIT → Supabase Storage (temp) → parse with `@triathlon/engine` → store in DB → delete temp file
- **Deployment** — Vercel Services (FastAPI Python + Next.js under same domain, free Hobby plan)
- **Stateless** — Python service holds no state, can migrate to AWS Lambda later

### Hobby Plan Constraints

| Resource | Limit | Impact |
|----------|-------|--------|
| Cron frequency | 1x/day max | Daily sync only; on-demand is primary |
| Function timeout | 300s (with Fluid Compute) | Max ~10 activities per sync invocation |
| Response body | 4.5MB | FIT files go through Supabase Storage, not HTTP body |
| CPU hours | 100 GB-hrs/month | Sufficient for 50 athletes |
| Supabase Storage | 1GB (free) | Temp FIT files deleted after processing; ~0 steady-state |

## 2. Architecture

```
Browser                  Vercel (same domain)
───────                  ────────────────────
Settings UI  ──POST──→  /api/garmin/connect     (Next.js Route Handler)
                              │
                              │ HTTP + X-Service-Key
                              ▼
                         /server/garmin/login     (Python FastAPI)
                              │
                              │ python-garminconnect
                              ▼
                         Garmin Connect SSO
                              │
                              │ tokens (encrypted → athlete_secrets)
                              ▼
Sync button  ──POST──→  /api/garmin/sync          (Next.js Route Handler)
                              │
                              │ HTTP + X-Service-Key
                              ▼
                         /server/garmin/sync       (Python FastAPI)
                              │
                              │ FIT ZIP bytes
                              ▼
                         Supabase Storage           (temp bucket: garmin-fit)
                              │
                              │ download + delete
                              ▼
                         Next.js Route Handler
                              │
                              │ parseFitFile() + analyzeActivity()
                              ▼
                         Supabase DB (activities + activity_samples)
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
       or { mfa_required: true }
Error:    { error: string, code: "invalid_credentials" | "rate_limited" | "mfa_required" }
```

Flow:
1. Validate `X-Service-Key` header matches `GARMIN_SERVICE_SECRET`
2. Create `Garmin(email, password)` instance
3. Call `garmin.login()` — uses 5-strategy cascade (plain requests, no curl_cffi)
4. If MFA required → return `{mfa_required: true}`
5. If MFA code provided → `garmin.login(prompt_mfa=lambda: mfa_code)`
6. On success → serialize tokens via `garmin.client.dump()` to memory (not disk)
7. Return serialized tokens as JSON string

**POST /server/garmin/sync**
```
Request:  { 
  tokens: string, 
  since_date?: string,       // ISO date, default 7 days ago
  known_ids?: string[],      // garmin activity IDs already synced
  supabase_url: string,      // for uploading FIT to Storage
  supabase_key: string,      // service role key (server-to-server)
  athlete_id: string         // for storage path namespacing
}
Response: { 
  activities: [{ 
    garmin_id: string, 
    sport: string, 
    start_time: string,
    storage_path: string     // path in Supabase Storage bucket
  }],
  new_tokens?: string,       // if tokens were refreshed during sync
  has_more: boolean          // true if more activities remain to sync
}
```

Flow:
1. Validate `X-Service-Key`
2. Load tokens from request body
3. Call `garmin.get_activities_by_date(since, today)`
4. Filter out `known_ids`
5. For each new activity (max 10 per invocation):
   - `garmin.download_activity(id, dl_fmt=ORIGINAL)` → ZIP bytes
   - Upload to Supabase Storage: `garmin-fit/{athlete_id}/{garmin_id}.zip`
   - Record `storage_path`
6. If more activities remain beyond the 10 limit, set `has_more: true`
7. If tokens refreshed, include `new_tokens`
8. Return activities metadata (no FIT bytes in response body)

**GET /server/health**
```
Response: { ok: true, version: "0.1.0" }
```

Note: Removed the separate `/server/garmin/refresh` endpoint. Token refresh happens automatically within `python-garminconnect` during any API call. The sync endpoint returns `new_tokens` if they changed.

### Dependencies (`services/garmin/requirements.txt`)
```
fastapi>=0.115.0
uvicorn>=0.30.0
garminconnect>=0.3.2
supabase>=2.0.0
```

No `curl_cffi` initially — use plain requests (strategy 2). Add later if rate limiting becomes an issue.

### Security
- Validates `X-Service-Key` header on every request against `GARMIN_SERVICE_SECRET`
- No direct public access — Next.js Route Handlers are the only callers
- Tokens are opaque blobs passed through; Python service is stateless
- Supabase service role key passed per-request for Storage uploads (not stored in Python env)

## 4. Next.js Route Handlers

### POST /api/garmin/connect

```
Request:  { email: string, password: string, mfa_code?: string }
Response: { connected: true, garmin_name: string }
       or { mfa_required: true }
```

Rate limit: 3 attempts per user per hour (tracked in memory or via Supabase).

Flow:
1. `getAuthContext()` — verify user is authenticated
2. `checkCsrf(request)` — CSRF validation
3. Call Python `POST /server/garmin/login` with `X-Service-Key`
4. If `mfa_required` → return to client for MFA input
5. On success → encrypt tokens with AES-256-GCM → store in `athlete_secrets.garmin_tokens`
6. Store garmin email in `athlete_secrets.garmin_email`
7. Trigger initial backfill: call `/api/garmin/sync` with `since_date = 30 days ago`
8. Return success

### Token Encryption

```typescript
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ENCRYPTION_KEY = process.env.GARMIN_ENCRYPTION_KEY!; // 32-byte hex string

function encrypt(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: iv:tag:ciphertext (all base64)
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decrypt(encoded: string): string {
  const [ivB64, tagB64, dataB64] = encoded.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
```

`GARMIN_ENCRYPTION_KEY` is a separate env var (not the same as `GARMIN_SERVICE_SECRET`).

### POST /api/garmin/sync

```
Request:  { since_date?: string }  (uses authenticated user's stored tokens)
Response: { synced: number, activities: [{ id, sport, startTime }], has_more: boolean }
```

Flow:
1. `getAuthContext()` — get athleteId
2. Read + decrypt tokens from `athlete_secrets`
3. Read known garmin IDs: `SELECT garmin_activity_id FROM activities WHERE athlete_id = ? AND garmin_activity_id IS NOT NULL`
4. Call Python `POST /server/garmin/sync` with:
   - decrypted tokens
   - known_ids
   - since_date (default: 7 days, or 30 days for backfill)
   - supabase_url + service_role_key (for Storage upload)
   - athlete_id (for path namespacing)
5. For each returned activity:
   a. Download FIT ZIP from Supabase Storage (`storage_path`)
   b. Unzip with JSZip → extract .FIT buffer
   c. `parseFitFile(fitBuffer)` → Activity object
   d. `analyzeActivity(activity, athleteConfig)` → metrics
   e. INSERT into `activities` with `garmin_activity_id` for dedup
   f. INSERT into `activity_samples`
   g. Delete temp file from Supabase Storage
6. If `new_tokens` returned → encrypt + update `athlete_secrets`
7. Update `athlete_secrets.garmin_last_sync = now()`
8. `refreshAthleteSummary(supabase, athleteId)`
9. If `has_more` → return `has_more: true` so UI can trigger another sync round
10. Return synced count + activity summaries

### POST /api/garmin/disconnect

```
Request:  {}
Response: { disconnected: true }
```

Flow:
1. `getAuthContext()` — get athleteId
2. `checkCsrf(request)`
3. UPDATE `athlete_secrets` SET `garmin_tokens = NULL, garmin_email = NULL, garmin_last_sync = NULL`
4. Return success (existing synced activities remain)

### GET /api/garmin/cron

Protected by `CRON_SECRET` header (Vercel Cron). Runs once daily at 6am UTC.

Flow:
1. Validate `CRON_SECRET` from `Authorization: Bearer <secret>` header
2. Query all athletes with `garmin_tokens IS NOT NULL`, ordered by `garmin_last_sync ASC NULLS FIRST` (least recently synced first)
3. For each athlete (max 20 per cron run, stagger 10s between each):
   a. Decrypt tokens
   b. Call Python `/server/garmin/sync` with tokens + known_ids + since 7 days
   c. If sync returns activities → process FIT files (same pipeline as on-demand)
   d. If tokens refreshed → encrypt + update
   e. If token invalid (auth error) → set `garmin_tokens = NULL`, athlete must reconnect
   f. If rate limited → stop processing remaining athletes, log warning
   g. Log result per athlete
4. Return summary: `{ processed: N, synced: M, errors: E }`

Max 20 athletes per cron * 10s stagger = 200s, leaves 100s headroom within 300s timeout.

## 5. Supabase Storage — Temp Bucket

### Bucket: `garmin-fit`

- **Access:** Private (service role only)
- **Retention:** Files deleted immediately after processing
- **Path pattern:** `{athlete_id}/{garmin_activity_id}.zip`
- **Max file size:** 50MB (Supabase free tier limit, far exceeds typical FIT ~1.5MB)

Created via migration or Supabase dashboard. RLS not needed — accessed only via service role key.

### Why Storage instead of HTTP body:
- Avoids 4.5MB Vercel response body limit
- Python uploads directly to Storage, Node.js downloads from Storage
- Allows processing 10 activities per sync (vs 3 with base64)
- Clean separation: Python handles Garmin API, doesn't need to know about the response body limit

## 6. First Sync (Backfill)

When an athlete first connects Garmin:

1. Connect endpoint stores tokens and triggers sync with `since_date = 30 days ago`
2. First sync processes up to 10 activities, returns `has_more: true` if more remain
3. UI shows progress and automatically triggers subsequent sync rounds
4. Each round processes 10 more activities until `has_more: false`
5. Typical backfill: 30 days ≈ 15-25 activities = 2-3 rounds = ~60-90 seconds total

The UI shows a progress indicator: "Sincronizando... 10 de 23 actividades"

## 7. Database Changes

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

-- INSERT policy on athlete_secrets (may already exist from auth migration — safe with IF NOT EXISTS pattern)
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
```

## 8. Vercel Configuration

### vercel.json (repo root — NEW file)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "experimentalServices": {
    "web": {
      "entrypoint": "apps/web",
      "routePrefix": "/"
    },
    "backend": {
      "entrypoint": "services/garmin/main.py",
      "routePrefix": "/server"
    }
  },
  "crons": [
    { "path": "/api/garmin/cron", "schedule": "0 6 * * *" }
  ]
}
```

### Vercel Dashboard changes:
- Root Directory: change from `apps/web` to repo root
- Framework: set to "Services" if using experimentalServices
- Environment variables:
  - `GARMIN_SERVICE_SECRET` — shared auth between services
  - `GARMIN_ENCRYPTION_KEY` — 32-byte hex for AES-256-GCM token encryption
  - `CRON_SECRET` — Vercel Cron authentication

### Local development:
- Next.js: `npm run dev` (port 3000)
- Python: `cd services/garmin && pip install -r requirements.txt && uvicorn main:app --port 8000`
- Next.js rewrites `/server/*` to `localhost:8000/server/*` in dev mode

## 9. UI Components

### GarminConnect component (`apps/web/src/components/settings/GarminConnect.tsx`)

States:
1. **Not connected** — "Conectar Garmin" button → opens modal with email/password form
   - Consent disclaimer: "Tus credenciales se envian directamente a Garmin y nunca se almacenan en TibuAI."
2. **MFA required** — MFA code input field (6 digits)
3. **Connecting + backfill** — "Conectando..." then "Sincronizando 10 de 23 actividades..."
4. **Connected** — Shows garmin email, last sync time, "Sincronizar" button, "Desconectar" link
5. **Syncing** — Loading spinner with progress count
6. **Error** — Error message with retry option. Specific messages:
   - "Credenciales incorrectas" (invalid_credentials)
   - "Garmin esta limitando las solicitudes. Intenta en 15 minutos" (rate_limited)
   - "La conexion con Garmin ha expirado. Reconecta tu cuenta" (token_expired)
   - "El servicio de Garmin no esta disponible. Intenta mas tarde" (service_unavailable)

Renders in the Settings page (`/settings`).

## 10. FIT Processing Pipeline

```
Supabase Storage (garmin-fit/{athlete_id}/{garmin_id}.zip)
  → download via service role
  → unzip (JSZip)
  → extract .FIT file
  → ArrayBuffer
  → parseFitFile() (@triathlon/engine)
  → Activity object
  → analyzeActivity(activity, athleteConfig) (@triathlon/engine)
  → ActivityMetrics
  → INSERT activities + activity_samples (Supabase DB)
  → refreshAthleteSummary()
  → DELETE temp ZIP from Storage
```

If `parseFitFile()` fails for a specific activity, log the error, skip it, and continue with the rest. Don't fail the entire sync.

## 11. Error Handling

| Error | Source | Handling |
|-------|--------|----------|
| Invalid credentials | Python login | Return clear message, don't store anything |
| MFA required | Python login | Return mfa_required, UI shows code input |
| Rate limited (429) | Python login/sync | Return rate_limited with retry hint; cron stops processing remaining athletes |
| Token expired + refresh fails | Python sync | Set garmin_tokens = NULL, return token_expired |
| Garmin auth broken (lib update needed) | Python any | Log, return service_unavailable |
| FIT parse fails | Next.js sync | Skip activity, log error, continue with others |
| Storage upload fails | Python sync | Skip activity, log error, continue |
| Timeout (>300s) | Vercel | Process fewer athletes in cron; on-demand handles own athlete only |

## 12. Risk Mitigation

| Risk | Probability | Mitigation |
|------|------------|------------|
| Garmin breaks auth | High (every 2-4 weeks) | Monitor `python-garminconnect` releases; `pip install --upgrade` in Python service; FIT upload as fallback always works |
| Rate limiting with 50 athletes | High | 10s stagger in cron; max 20 athletes/cron; on-demand as primary mechanism |
| experimentalServices changes | Low-Medium | Stateless Python service can migrate to Railway/Lambda with URL change only |
| Token expiration cascade | Medium | Cron processes least-recently-synced first; athletes can reconnect via UI |
| Vercel Hobby CPU limits | Low | Monitor usage; upgrade to Pro if needed |

## 13. Files to Create/Modify

### New Files
```
services/garmin/                    # Python FastAPI service
  main.py                           # FastAPI app with all endpoints
  requirements.txt                  # garminconnect, fastapi, uvicorn, supabase

vercel.json                         # Services config + cron (repo root)

supabase/migrations/004_garmin_sync.sql

apps/web/src/lib/garmin/
  crypto.ts                          # AES-256-GCM encrypt/decrypt for tokens
  sync.ts                            # Shared sync pipeline (used by on-demand + cron)

apps/web/src/app/(app)/api/garmin/
  connect/route.ts                  # POST — login + store tokens + backfill
  sync/route.ts                     # POST — on-demand sync
  disconnect/route.ts               # POST — remove tokens
  cron/route.ts                     # GET — daily sync (Vercel Cron)

apps/web/src/components/settings/
  GarminConnect.tsx                  # Connect/disconnect/sync UI
```

### Modified Files
```
apps/web/next.config.ts             # Add rewrites for local dev (/server/* → localhost:8000)
apps/web/src/app/(app)/settings/page.tsx  # Add GarminConnect component
apps/web/package.json               # Add jszip dependency
```

### Deleted Files
```
apps/web/src/app/(app)/api/auth/garmin/[...garmin]/route.ts  # Replace old stub
```

## 14. Environment Variables

```
GARMIN_SERVICE_SECRET=<random-32-chars>       # Shared auth between services
GARMIN_ENCRYPTION_KEY=<64-char-hex-string>    # 32 bytes for AES-256-GCM
CRON_SECRET=<vercel-cron-secret>              # Vercel Cron authentication
```

Generate:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # GARMIN_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # GARMIN_SERVICE_SECRET
```
