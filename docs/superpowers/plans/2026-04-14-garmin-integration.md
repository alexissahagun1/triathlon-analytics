# Garmin Connect Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate Garmin Connect via `python-garminconnect` to auto-sync athlete activities into TibuAI.

**Architecture:** Two Vercel Services (Next.js + Python FastAPI) under same domain. Python handles Garmin API calls, uploads FIT files to Supabase Storage. Next.js downloads, parses with `@triathlon/engine`, and stores in DB. Tokens encrypted with AES-256-GCM.

**Tech Stack:** Python 3.12, FastAPI, garminconnect, Vercel Services, Supabase Storage, JSZip, Node.js crypto.

**Spec:** `docs/superpowers/specs/2026-04-14-garmin-integration-design.md`

---

## Task Dependency Graph

```
Task 1 (DB migration) ──── independent
Task 2 (Python service) ── independent
Task 3 (vercel.json + next.config rewrites) ── independent
Task 4 (crypto utils) ──── independent
Task 5 (Supabase Storage bucket) ── independent
Task 6 (jszip dependency) ── independent
Task 7 (sync pipeline lib) ── depends on 4, 6
Task 8 (API routes: connect/sync/disconnect/cron) ── depends on 7
Task 9 (API client functions) ── depends on 8
Task 10 (GarminConnect UI component) ── depends on 9
Task 11 (Settings page integration) ── depends on 10
Task 12 (Delete old Garmin stub) ── depends on 8
```

**Parallelizable:** Tasks 1-6 are all independent.

---

## Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/004_garmin_sync.sql`

- [ ] **Step 1: Create migration file**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase migration new garmin_sync
```

- [ ] **Step 2: Write migration SQL**

Write this to the newly created migration file:

```sql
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
```

- [ ] **Step 3: Apply locally**

```bash
cd /Users/sw/Documents/triathlon-analytics && supabase db reset
```

Expected: All migrations apply cleanly.

- [ ] **Step 4: Push to cloud**

```bash
SUPABASE_ACCESS_TOKEN=$(grep SUPABASE_ACCESS_TOKEN .env | cut -d= -f2) supabase db push
```

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/ && git commit -m "feat(db): add garmin sync columns and dedup index"
```

---

## Task 2: Python FastAPI Service

**Files:**
- Create: `services/garmin/main.py`
- Create: `services/garmin/requirements.txt`

- [ ] **Step 1: Create directory**

```bash
mkdir -p /Users/sw/Documents/triathlon-analytics/services/garmin
```

- [ ] **Step 2: Create requirements.txt**

Create `services/garmin/requirements.txt`:

```
fastapi>=0.115.0
uvicorn>=0.30.0
garminconnect>=0.3.2
supabase>=2.0.0
```

- [ ] **Step 3: Create main.py**

Create `services/garmin/main.py`:

```python
import os
import io
import json
import base64
import tempfile
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from garminconnect import Garmin
from supabase import create_client

app = FastAPI(title="TibuAI Garmin Service", version="0.1.0")

SERVICE_SECRET = os.environ.get("GARMIN_SERVICE_SECRET", "")


def verify_key(x_service_key: str = Header(...)):
    if not SERVICE_SECRET or x_service_key != SERVICE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid service key")


# --- Models ---

class LoginRequest(BaseModel):
    email: str
    password: str
    mfa_code: str | None = None


class LoginResponse(BaseModel):
    tokens: str
    athlete_name: str


class MfaResponse(BaseModel):
    mfa_required: bool = True


class SyncRequest(BaseModel):
    tokens: str
    since_date: str | None = None
    known_ids: list[str] = []
    supabase_url: str
    supabase_key: str
    athlete_id: str


class SyncActivity(BaseModel):
    garmin_id: str
    sport: str
    start_time: str
    storage_path: str


class SyncResponse(BaseModel):
    activities: list[SyncActivity]
    new_tokens: str | None = None
    has_more: bool = False


class ErrorResponse(BaseModel):
    error: str
    code: str


# --- Helpers ---

def load_garmin_from_tokens(tokens_json: str) -> Garmin:
    """Create a Garmin instance and restore session from serialized tokens."""
    tokens = json.loads(tokens_json)
    garmin = Garmin()
    garmin.garth.loads(tokens)
    return garmin


def serialize_tokens(garmin: Garmin) -> str:
    """Serialize current session tokens to JSON string."""
    return garmin.garth.dumps()


def map_sport(garmin_type: str) -> str:
    """Map Garmin activity type to TibuAI sport enum."""
    t = (garmin_type or "").lower()
    if "cycling" in t or "biking" in t:
        return "bike"
    if "running" in t or "trail" in t:
        return "run"
    if "swimming" in t or "pool" in t or "open_water" in t:
        return "swim"
    if "triathlon" in t or "multisport" in t:
        return "multisport"
    return "other"


# --- Endpoints ---

@app.get("/server/health")
def health():
    return {"ok": True, "version": "0.1.0"}


@app.post(
    "/server/garmin/login",
    response_model=LoginResponse | MfaResponse,
    responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
)
def login(req: LoginRequest, x_service_key: str = Header(...)):
    verify_key(x_service_key)

    try:
        garmin = Garmin(req.email, req.password)

        if req.mfa_code:
            garmin.login(prompt_mfa=lambda: req.mfa_code)
        else:
            try:
                garmin.login()
            except Exception as e:
                if "MFA" in str(e).upper():
                    return MfaResponse()
                raise

        display_name = garmin.get_full_name() or req.email.split("@")[0]
        tokens = serialize_tokens(garmin)

        return LoginResponse(tokens=tokens, athlete_name=display_name)

    except Exception as e:
        msg = str(e).lower()
        if "credentials" in msg or "password" in msg or "authentication" in msg:
            raise HTTPException(
                status_code=401,
                detail=json.dumps({"error": "Credenciales incorrectas", "code": "invalid_credentials"}),
            )
        if "rate" in msg or "429" in msg or "too many" in msg:
            raise HTTPException(
                status_code=429,
                detail=json.dumps({"error": "Garmin esta limitando solicitudes", "code": "rate_limited"}),
            )
        raise HTTPException(
            status_code=502,
            detail=json.dumps({"error": "Error al conectar con Garmin", "code": "service_unavailable"}),
        )


@app.post(
    "/server/garmin/sync",
    response_model=SyncResponse,
    responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
)
def sync(req: SyncRequest, x_service_key: str = Header(...)):
    verify_key(x_service_key)

    MAX_PER_SYNC = 10

    try:
        garmin = load_garmin_from_tokens(req.tokens)
    except Exception:
        raise HTTPException(
            status_code=401,
            detail=json.dumps({"error": "Token expirado", "code": "token_expired"}),
        )

    # Determine date range
    if req.since_date:
        since = req.since_date
    else:
        since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    try:
        all_activities = garmin.get_activities_by_date(since, today)
    except Exception as e:
        if "429" in str(e) or "rate" in str(e).lower():
            raise HTTPException(
                status_code=429,
                detail=json.dumps({"error": "Rate limited por Garmin", "code": "rate_limited"}),
            )
        raise HTTPException(
            status_code=502,
            detail=json.dumps({"error": "Error al obtener actividades", "code": "service_unavailable"}),
        )

    known_set = set(req.known_ids)
    new_activities = [
        a for a in all_activities
        if str(a.get("activityId")) not in known_set
    ]

    has_more = len(new_activities) > MAX_PER_SYNC
    to_process = new_activities[:MAX_PER_SYNC]

    # Init Supabase client for Storage uploads
    sb = create_client(req.supabase_url, req.supabase_key)

    results: list[SyncActivity] = []

    for act in to_process:
        garmin_id = str(act["activityId"])
        sport = map_sport(act.get("activityType", {}).get("typeKey", ""))
        start_time = act.get("startTimeLocal", act.get("startTimeGMT", ""))

        try:
            fit_zip = garmin.download_activity(
                garmin_id, dl_fmt=Garmin.ActivityDownloadFormat.ORIGINAL
            )
            storage_path = f"{req.athlete_id}/{garmin_id}.zip"
            sb.storage.from_("garmin-fit").upload(
                path=storage_path,
                file=fit_zip,
                file_options={"content-type": "application/zip", "upsert": "true"},
            )
            results.append(SyncActivity(
                garmin_id=garmin_id,
                sport=sport,
                start_time=start_time,
                storage_path=storage_path,
            ))
        except Exception as e:
            # Skip this activity but continue with others
            print(f"Failed to download/upload activity {garmin_id}: {e}")
            continue

    # Check if tokens were refreshed
    new_tokens_str = serialize_tokens(garmin)
    tokens_changed = new_tokens_str != req.tokens

    return SyncResponse(
        activities=results,
        new_tokens=new_tokens_str if tokens_changed else None,
        has_more=has_more,
    )
```

- [ ] **Step 4: Install dependencies locally and test**

```bash
cd /Users/sw/Documents/triathlon-analytics/services/garmin
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
GARMIN_SERVICE_SECRET=test uvicorn main:app --port 8000 &
sleep 3
curl -s http://localhost:8000/server/health | python3 -m json.tool
kill %1
deactivate
```

Expected: `{"ok": true, "version": "0.1.0"}`

- [ ] **Step 5: Add .venv to .gitignore**

Append to `services/garmin/.gitignore`:
```
.venv/
__pycache__/
```

- [ ] **Step 6: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add services/garmin/
git commit -m "feat: add Python FastAPI service for Garmin Connect integration"
```

---

## Task 3: Vercel Configuration + Next.js Rewrites

**Files:**
- Create: `vercel.json` (repo root)
- Modify: `apps/web/next.config.ts`

- [ ] **Step 1: Create vercel.json**

Create `/Users/sw/Documents/triathlon-analytics/vercel.json`:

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

- [ ] **Step 2: Add dev rewrites to next.config.ts**

Add a `rewrites` function to `apps/web/next.config.ts` so `/server/*` routes to the local Python service during development:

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
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
  async rewrites() {
    return process.env.NODE_ENV === 'development'
      ? [{ source: '/server/:path*', destination: 'http://127.0.0.1:8000/server/:path*' }]
      : [];
  },
};

export default nextConfig;
```

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add vercel.json apps/web/next.config.ts
git commit -m "feat: add Vercel Services config and dev rewrites for Python backend"
```

---

## Task 4: Token Encryption Utilities

**Files:**
- Create: `apps/web/src/lib/garmin/crypto.ts`

- [ ] **Step 1: Create crypto module**

Create `apps/web/src/lib/garmin/crypto.ts`:

```typescript
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

function getKey(): Buffer {
  const hex = process.env.GARMIN_ENCRYPTION_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error('GARMIN_ENCRYPTION_KEY must be a 64-char hex string (32 bytes)');
  }
  return Buffer.from(hex, 'hex');
}

export function encryptTokens(plaintext: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptTokens(encoded: string): string {
  const key = getKey();
  const [ivB64, tagB64, dataB64] = encoded.split(':');
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted token format');
  }
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
```

- [ ] **Step 2: Generate encryption key and add to .env.local**

```bash
KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "GARMIN_ENCRYPTION_KEY=$KEY" >> /Users/sw/Documents/triathlon-analytics/apps/web/.env.local
SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "GARMIN_SERVICE_SECRET=$SECRET" >> /Users/sw/Documents/triathlon-analytics/apps/web/.env.local
```

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/lib/garmin/crypto.ts
git commit -m "feat: add AES-256-GCM encryption for Garmin tokens"
```

---

## Task 5: Supabase Storage Bucket

- [x] **Step 1: Create the garmin-fit bucket**

```bash
cd /Users/sw/Documents/triathlon-analytics
SUPABASE_ACCESS_TOKEN=$(grep SUPABASE_ACCESS_TOKEN .env | cut -d= -f2) \
  supabase storage create garmin-fit --project-ref nfrznqnrqbjtavgdcvxr 2>&1 || \
  echo "Bucket may already exist or create manually in dashboard"
```

If the CLI command doesn't work, create it manually in the Supabase dashboard:
1. Go to https://supabase.com/dashboard/project/nfrznqnrqbjtavgdcvxr/storage
2. Create bucket "garmin-fit", set to **private**

Also create locally for dev:
```bash
# Local bucket (requires supabase running)
curl -s -X POST http://127.0.0.1:54321/storage/v1/bucket \
  -H "Authorization: Bearer $(grep SUPABASE_SERVICE_ROLE_KEY apps/web/.env.local | head -1 | cut -d= -f2)" \
  -H "Content-Type: application/json" \
  -d '{"id":"garmin-fit","name":"garmin-fit","public":false}' || true
```

No commit needed — this is infrastructure, not code.

---

## Task 6: Install JSZip

**Files:**
- Modify: `apps/web/package.json`

- [ ] **Step 1: Install**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npm install jszip
```

- [ ] **Step 2: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/package.json package-lock.json
git commit -m "deps: add jszip for Garmin FIT file extraction"
```

---

## Task 7: Sync Pipeline Library

**Files:**
- Create: `apps/web/src/lib/garmin/sync.ts`

**Depends on:** Task 4 (crypto), Task 6 (jszip)

This is the shared sync logic used by both on-demand sync and cron.

- [ ] **Step 1: Create sync pipeline**

Create `apps/web/src/lib/garmin/sync.ts`:

```typescript
import JSZip from 'jszip';
import { parseGCJson, parseFitFile, analyzeActivity } from '@triathlon/engine';
import type { AthleteConfig } from '@triathlon/engine';
import { createAdmin } from '@/lib/supabase/admin';
import { refreshAthleteSummary } from '@/lib/athlete-summary';
import { encryptTokens, decryptTokens } from './crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
const SERVICE_SECRET = process.env.GARMIN_SERVICE_SECRET || '';

interface GarminSyncActivity {
  garmin_id: string;
  sport: string;
  start_time: string;
  storage_path: string;
}

interface GarminSyncResponse {
  activities: GarminSyncActivity[];
  new_tokens: string | null;
  has_more: boolean;
}

interface SyncResult {
  synced: number;
  activities: { id: string; sport: string; startTime: string }[];
  hasMore: boolean;
}

/**
 * Call the Python backend to sync activities from Garmin.
 * Downloads FIT files from Supabase Storage, parses them, stores in DB.
 */
export async function syncGarminActivities(
  supabase: SupabaseClient,
  athleteId: string,
  encryptedTokens: string,
  sinceDate?: string,
): Promise<SyncResult> {
  const admin = createAdmin();

  // Decrypt tokens for the Python service
  const tokens = decryptTokens(encryptedTokens);

  // Get known garmin IDs to avoid re-syncing
  const { data: existingActivities } = await supabase
    .from('activities')
    .select('garmin_activity_id')
    .eq('athlete_id', athleteId)
    .not('garmin_activity_id', 'is', null);

  const knownIds = (existingActivities ?? [])
    .map((a) => a.garmin_activity_id)
    .filter(Boolean) as string[];

  // Call Python sync endpoint
  const syncRes = await fetch(`${BACKEND_URL}/server/garmin/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': SERVICE_SECRET,
    },
    body: JSON.stringify({
      tokens,
      since_date: sinceDate,
      known_ids: knownIds,
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabase_key: process.env.SUPABASE_SERVICE_ROLE_KEY,
      athlete_id: athleteId,
    }),
  });

  if (!syncRes.ok) {
    const err = await syncRes.json().catch(() => ({ error: 'Sync failed' }));
    const parsed = typeof err.detail === 'string' ? JSON.parse(err.detail) : err;
    throw new Error(parsed.error || 'Sync failed');
  }

  const syncData: GarminSyncResponse = await syncRes.json();

  // Get athlete config for analysis
  const { data: athlete } = await supabase
    .from('athletes')
    .select('name, weight_kg, ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max')
    .eq('id', athleteId)
    .single();

  const config: AthleteConfig = {
    weightKg: athlete?.weight_kg ?? 70,
    ftp: athlete?.ftp ?? undefined,
    cp: athlete?.cp ?? undefined,
    wPrime: athlete?.w_prime ?? undefined,
    maxHR: athlete?.max_hr ?? undefined,
    lthr: athlete?.lthr ?? undefined,
    restingHR: athlete?.resting_hr ?? undefined,
    vo2max: athlete?.vo2max ?? undefined,
  };

  const results: { id: string; sport: string; startTime: string }[] = [];

  // Process each activity: download FIT from Storage → parse → store → delete temp
  for (const act of syncData.activities) {
    try {
      // Download ZIP from Supabase Storage
      const { data: zipData, error: dlError } = await admin.storage
        .from('garmin-fit')
        .download(act.storage_path);

      if (dlError || !zipData) {
        console.error(`Failed to download ${act.storage_path}:`, dlError);
        continue;
      }

      // Unzip and extract .FIT file
      const zipBuffer = await zipData.arrayBuffer();
      const zip = await JSZip.loadAsync(zipBuffer);
      const fitFileName = Object.keys(zip.files).find((f) => f.toLowerCase().endsWith('.fit'));

      if (!fitFileName) {
        console.error(`No .fit file in ZIP for activity ${act.garmin_id}`);
        continue;
      }

      const fitBuffer = await zip.files[fitFileName].async('arraybuffer');

      // Parse FIT file
      const activity = await parseFitFile(fitBuffer);
      activity.athlete = athlete?.name ?? 'Unknown';
      activity.weightKg = config.weightKg;

      // Analyze
      const metrics = analyzeActivity(activity, config);

      // Store activity
      const { data: stored, error: insertErr } = await supabase
        .from('activities')
        .insert({
          athlete_id: athleteId,
          garmin_activity_id: act.garmin_id,
          sport: act.sport,
          start_time: act.start_time || activity.startTime?.toISOString(),
          duration_secs: metrics.durationSecs,
          distance_km: metrics.distanceKm,
          source_filename: `garmin_${act.garmin_id}.fit`,
          metrics,
        })
        .select('id, sport, start_time')
        .single();

      if (insertErr) {
        // Likely duplicate — skip
        console.error(`Insert failed for ${act.garmin_id}:`, insertErr.message);
        continue;
      }

      // Store samples
      if (activity.samples?.length) {
        await supabase.from('activity_samples').insert({
          activity_id: stored!.id,
          samples: activity.samples,
        });
      }

      results.push({
        id: stored!.id,
        sport: stored!.sport,
        startTime: stored!.start_time,
      });

      // Delete temp ZIP from Storage
      await admin.storage.from('garmin-fit').remove([act.storage_path]);
    } catch (err) {
      console.error(`Failed to process activity ${act.garmin_id}:`, err);
      continue;
    }
  }

  // Update tokens if refreshed
  if (syncData.new_tokens) {
    const newEncrypted = encryptTokens(syncData.new_tokens);
    await supabase
      .from('athlete_secrets')
      .update({ garmin_tokens: newEncrypted, garmin_last_sync: new Date().toISOString() })
      .eq('athlete_id', athleteId);
  } else {
    await supabase
      .from('athlete_secrets')
      .update({ garmin_last_sync: new Date().toISOString() })
      .eq('athlete_id', athleteId);
  }

  // Refresh summary
  if (results.length > 0) {
    await refreshAthleteSummary(supabase, athleteId);
  }

  return {
    synced: results.length,
    activities: results,
    hasMore: syncData.has_more,
  };
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep -i "garmin" | head -10
```

Expected: No errors in garmin files.

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/lib/garmin/sync.ts
git commit -m "feat: add Garmin sync pipeline (FIT download → parse → store)"
```

---

## Task 8: API Route Handlers

**Files:**
- Create: `apps/web/src/app/(app)/api/garmin/connect/route.ts`
- Create: `apps/web/src/app/(app)/api/garmin/sync/route.ts`
- Create: `apps/web/src/app/(app)/api/garmin/disconnect/route.ts`
- Create: `apps/web/src/app/(app)/api/garmin/cron/route.ts`

**Depends on:** Task 7

- [ ] **Step 1: Create connect route**

Create `apps/web/src/app/(app)/api/garmin/connect/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { encryptTokens } from '@/lib/garmin/crypto';

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
const SERVICE_SECRET = process.env.GARMIN_SERVICE_SECRET || '';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const body = await request.json();
  const { email, password, mfa_code } = body;

  if (!email || !password) {
    return NextResponse.json({ error: 'Email y password requeridos' }, { status: 400 });
  }

  // Call Python login service
  const loginRes = await fetch(`${BACKEND_URL}/server/garmin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': SERVICE_SECRET,
    },
    body: JSON.stringify({ email, password, mfa_code }),
  });

  if (!loginRes.ok) {
    const err = await loginRes.json().catch(() => ({ detail: '{}' }));
    const parsed = typeof err.detail === 'string' ? JSON.parse(err.detail) : err;
    return NextResponse.json(
      { error: parsed.error || 'Error de conexion', code: parsed.code || 'unknown' },
      { status: loginRes.status },
    );
  }

  const data = await loginRes.json();

  // MFA required
  if (data.mfa_required) {
    return NextResponse.json({ mfa_required: true });
  }

  // Success — encrypt and store tokens
  const encrypted = encryptTokens(data.tokens);

  const { error: upsertErr } = await auth.supabase
    .from('athlete_secrets')
    .upsert({
      athlete_id: auth.athleteId,
      garmin_tokens: encrypted,
      garmin_email: email,
      garmin_last_sync: null,
    }, { onConflict: 'athlete_id' });

  if (upsertErr) {
    return NextResponse.json({ error: 'Error al guardar tokens' }, { status: 500 });
  }

  return NextResponse.json({
    connected: true,
    garmin_name: data.athlete_name,
  });
}
```

- [ ] **Step 2: Create sync route**

Create `apps/web/src/app/(app)/api/garmin/sync/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { syncGarminActivities } from '@/lib/garmin/sync';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  // Read encrypted tokens
  const { data: secrets } = await auth.supabase
    .from('athlete_secrets')
    .select('garmin_tokens')
    .eq('athlete_id', auth.athleteId)
    .single();

  if (!secrets?.garmin_tokens) {
    return NextResponse.json({ error: 'Garmin no conectado' }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const sinceDate = body.since_date as string | undefined;

  try {
    const result = await syncGarminActivities(
      auth.supabase,
      auth.athleteId,
      secrets.garmin_tokens,
      sinceDate,
    );

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';

    if (message.includes('expirado') || message.includes('expired')) {
      // Token expired — clear connection
      await auth.supabase
        .from('athlete_secrets')
        .update({ garmin_tokens: null, garmin_email: null })
        .eq('athlete_id', auth.athleteId);

      return NextResponse.json(
        { error: 'La conexion con Garmin ha expirado. Reconecta tu cuenta.', code: 'token_expired' },
        { status: 401 },
      );
    }

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
```

- [ ] **Step 3: Create disconnect route**

Create `apps/web/src/app/(app)/api/garmin/disconnect/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  await auth.supabase
    .from('athlete_secrets')
    .update({ garmin_tokens: null, garmin_email: null, garmin_last_sync: null })
    .eq('athlete_id', auth.athleteId);

  return NextResponse.json({ disconnected: true });
}
```

- [ ] **Step 4: Create cron route**

Create `apps/web/src/app/(app)/api/garmin/cron/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { createAdmin } from '@/lib/supabase/admin';
import { syncGarminActivities } from '@/lib/garmin/sync';

const MAX_ATHLETES_PER_CRON = 20;
const STAGGER_MS = 10_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(request: Request) {
  // Verify Vercel Cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdmin();

  // Get athletes with Garmin connected, least recently synced first
  const { data: athletes, error } = await admin
    .from('athlete_secrets')
    .select('athlete_id, garmin_tokens')
    .not('garmin_tokens', 'is', null)
    .order('garmin_last_sync', { ascending: true, nullsFirst: true })
    .limit(MAX_ATHLETES_PER_CRON);

  if (error || !athletes?.length) {
    return NextResponse.json({ processed: 0, synced: 0, errors: 0 });
  }

  let totalSynced = 0;
  let totalErrors = 0;

  for (let i = 0; i < athletes.length; i++) {
    const { athlete_id, garmin_tokens } = athletes[i];

    if (i > 0) await sleep(STAGGER_MS);

    try {
      const result = await syncGarminActivities(admin, athlete_id, garmin_tokens);
      totalSynced += result.synced;
    } catch (err) {
      totalErrors++;
      console.error(`Cron sync failed for athlete ${athlete_id}:`, err);

      // If token expired, clear connection
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('expirado') || msg.includes('expired')) {
        await admin
          .from('athlete_secrets')
          .update({ garmin_tokens: null, garmin_email: null })
          .eq('athlete_id', athlete_id);
      }

      // If rate limited, stop processing
      if (msg.includes('rate') || msg.includes('Rate')) {
        console.warn('Rate limited by Garmin — stopping cron');
        break;
      }
    }
  }

  return NextResponse.json({
    processed: athletes.length,
    synced: totalSynced,
    errors: totalErrors,
  });
}
```

- [ ] **Step 5: Verify TypeScript**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep -i "garmin" | head -20
```

Expected: No errors.

- [ ] **Step 6: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/app/\(app\)/api/garmin/
git commit -m "feat: add Garmin API routes (connect, sync, disconnect, cron)"
```

---

## Task 9: API Client Functions

**Files:**
- Modify: `apps/web/src/lib/api.ts`

**Depends on:** Task 8

- [ ] **Step 1: Add Garmin API functions**

Append to `apps/web/src/lib/api.ts`:

```typescript
export async function connectGarmin(email: string, password: string, mfaCode?: string) {
  const res = await authFetch(`${BASE}/api/garmin/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, mfa_code: mfaCode }),
  });
  return res.json();
}

export async function syncGarmin(sinceDate?: string) {
  const res = await authFetch(`${BASE}/api/garmin/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ since_date: sinceDate }),
  });
  return res.json();
}

export async function disconnectGarmin() {
  const res = await authFetch(`${BASE}/api/garmin/disconnect`, {
    method: 'POST',
  });
  return res.json();
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/lib/api.ts
git commit -m "feat: add Garmin API client functions"
```

---

## Task 10: GarminConnect UI Component

**Files:**
- Create: `apps/web/src/components/settings/GarminConnect.tsx`

**Depends on:** Task 9

- [ ] **Step 1: Create component**

Create `apps/web/src/components/settings/GarminConnect.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { connectGarmin, syncGarmin, disconnectGarmin } from '@/lib/api';

interface Props {
  garminEmail: string | null;
  lastSync: string | null;
}

type State = 'disconnected' | 'login' | 'mfa' | 'connecting' | 'connected' | 'syncing' | 'error';

export default function GarminConnect({ garminEmail, lastSync }: Props) {
  const [state, setState] = useState<State>(garminEmail ? 'connected' : 'disconnected');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [connectedEmail, setConnectedEmail] = useState(garminEmail);
  const [syncTime, setSyncTime] = useState(lastSync);
  const [error, setError] = useState('');
  const [syncProgress, setSyncProgress] = useState('');

  async function handleConnect() {
    setError('');
    setState('connecting');

    try {
      const result = await connectGarmin(email, password, mfaCode || undefined);

      if (result.mfa_required) {
        setState('mfa');
        return;
      }

      setConnectedEmail(email);
      setEmail('');
      setPassword('');
      setMfaCode('');
      setState('connected');

      // Trigger initial backfill
      handleSync(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar');
      setState('error');
    }
  }

  async function handleSync(backfill = false) {
    setError('');
    setState('syncing');
    setSyncProgress('Sincronizando...');

    let totalSynced = 0;
    let hasMore = true;
    const sinceDate = backfill
      ? new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]
      : undefined;

    try {
      while (hasMore) {
        const result = await syncGarmin(sinceDate);
        totalSynced += result.synced;
        hasMore = result.hasMore;

        if (hasMore) {
          setSyncProgress(`Sincronizando... ${totalSynced} actividades`);
        }
      }

      setSyncTime(new Date().toISOString());
      setSyncProgress(
        totalSynced > 0
          ? `${totalSynced} actividad${totalSynced > 1 ? 'es' : ''} sincronizada${totalSynced > 1 ? 's' : ''}`
          : 'Todo al dia',
      );
      setState('connected');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al sincronizar';
      if (msg.includes('expirado') || msg.includes('expired')) {
        setConnectedEmail(null);
        setState('disconnected');
        setError('La conexion con Garmin ha expirado. Reconecta tu cuenta.');
      } else {
        setError(msg);
        setState('connected');
      }
    }
  }

  async function handleDisconnect() {
    try {
      await disconnectGarmin();
      setConnectedEmail(null);
      setSyncTime(null);
      setSyncProgress('');
      setState('disconnected');
    } catch {
      setError('Error al desconectar');
    }
  }

  function formatSyncTime(iso: string | null) {
    if (!iso) return 'Nunca';
    const d = new Date(iso);
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  // Disconnected state
  if (state === 'disconnected') {
    return (
      <div>
        <button
          onClick={() => setState('login')}
          className="min-h-[44px] text-[11px] font-medium border border-border-1 text-text-1 px-5 py-2 rounded-lg cursor-pointer hover:border-accent/40 transition-colors"
        >
          Conectar Garmin
        </button>
        {error && <p className="text-[11px] text-danger mt-2">{error}</p>}
      </div>
    );
  }

  // Login form
  if (state === 'login' || state === 'connecting' || state === 'error') {
    return (
      <div className="space-y-3">
        <p className="text-[10px] text-text-4">
          Tus credenciales se envian directamente a Garmin y nunca se almacenan en TibuAI.
        </p>
        <input
          type="email"
          placeholder="Email de Garmin"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 placeholder:text-text-4 focus:border-accent focus:outline-none transition-colors"
        />
        <input
          type="password"
          placeholder="Password de Garmin"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 placeholder:text-text-4 focus:border-accent focus:outline-none transition-colors"
        />
        {error && <p className="text-[11px] text-danger">{error}</p>}
        <div className="flex gap-2">
          <button
            onClick={handleConnect}
            disabled={state === 'connecting' || !email || !password}
            className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {state === 'connecting' ? 'Conectando...' : 'Conectar'}
          </button>
          <button
            onClick={() => { setState('disconnected'); setError(''); }}
            className="min-h-[44px] text-[11px] text-text-3 px-3 py-2 cursor-pointer hover:text-text-1 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  // MFA input
  if (state === 'mfa') {
    return (
      <div className="space-y-3">
        <p className="text-[11px] text-text-2">Garmin requiere verificacion. Ingresa el codigo MFA:</p>
        <input
          type="text"
          placeholder="Codigo MFA (6 digitos)"
          value={mfaCode}
          onChange={(e) => setMfaCode(e.target.value)}
          maxLength={6}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 text-center tracking-[0.3em] font-mono focus:border-accent focus:outline-none transition-colors"
        />
        <button
          onClick={handleConnect}
          disabled={mfaCode.length < 6}
          className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          Verificar
        </button>
      </div>
    );
  }

  // Connected / Syncing
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[12px] font-medium text-text-1 block">{connectedEmail}</span>
          <span className="text-[10px] text-text-3">
            Ultima sync: {formatSyncTime(syncTime)}
          </span>
        </div>
        <button
          onClick={handleDisconnect}
          className="text-[10px] text-danger hover:underline cursor-pointer"
        >
          Desconectar
        </button>
      </div>

      {syncProgress && (
        <p className="text-[11px] text-text-2">{syncProgress}</p>
      )}

      <button
        onClick={() => handleSync(false)}
        disabled={state === 'syncing'}
        className="min-h-[44px] text-[11px] font-medium border border-border-1 text-text-1 px-5 py-2 rounded-lg cursor-pointer hover:border-accent/40 transition-colors disabled:opacity-50"
      >
        {state === 'syncing' ? 'Sincronizando...' : 'Sincronizar ahora'}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/components/settings/GarminConnect.tsx
git commit -m "feat: add GarminConnect UI component with login, MFA, sync, disconnect"
```

---

## Task 11: Settings Page Integration

**Files:**
- Modify: `apps/web/src/app/(app)/settings/page.tsx`

**Depends on:** Task 10

- [ ] **Step 1: Add GarminConnect to settings page**

In `apps/web/src/app/(app)/settings/page.tsx`, add the import at the top:

```typescript
import GarminConnect from '@/components/settings/GarminConnect';
```

Then add this section **after the Upload section** and **before the Logout section** (between the upload `</div>` and the logout `<div>`):

```typescript
      {/* Garmin */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Garmin Connect
        </span>
        <GarminConnect garminEmail={garminEmail} lastSync={garminLastSync} />
      </div>
```

Also add state for Garmin data in the `useEffect` — after the athlete data fetch, query athlete_secrets:

```typescript
  const [garminEmail, setGarminEmail] = useState<string | null>(null);
  const [garminLastSync, setGarminLastSync] = useState<string | null>(null);
```

And in the `useEffect`, after fetching athlete data:

```typescript
      // Fetch Garmin connection status
      const { data: secrets } = await supabase
        .from('athlete_secrets')
        .select('garmin_email, garmin_last_sync')
        .eq('athlete_id', data.id)
        .single();

      if (secrets) {
        setGarminEmail(secrets.garmin_email);
        setGarminLastSync(secrets.garmin_last_sync);
      }
```

- [ ] **Step 2: Verify compile**

```bash
cd /Users/sw/Documents/triathlon-analytics/apps/web && npx tsc --noEmit --pretty 2>&1 | grep -i "settings" | head -10
```

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git add apps/web/src/app/\(app\)/settings/page.tsx
git commit -m "feat: integrate GarminConnect component into settings page"
```

---

## Task 12: Delete Old Garmin Stub

**Files:**
- Delete: `apps/web/src/app/(app)/api/auth/garmin/[...garmin]/route.ts`

**Depends on:** Task 8

- [ ] **Step 1: Delete the stub**

```bash
rm -rf /Users/sw/Documents/triathlon-analytics/apps/web/src/app/\(app\)/api/auth/garmin/
```

- [ ] **Step 2: Verify no broken imports**

```bash
cd /Users/sw/Documents/triathlon-analytics && grep -r "auth/garmin" apps/web/src/ || echo "No references found"
```

Expected: "No references found"

- [ ] **Step 3: Commit**

```bash
cd /Users/sw/Documents/triathlon-analytics
git rm -r apps/web/src/app/\(app\)/api/auth/garmin/
git commit -m "chore: remove old Garmin OAuth stub (replaced by garmin/connect)"
```

---

## Summary — Execution Order

| Group | Tasks | Can Parallelize |
|-------|-------|-----------------|
| A | 1, 2, 3, 4, 5, 6 | Yes — all independent |
| B | 7 (needs 4, 6) | After Group A |
| C | 8 (needs 7), 12 (needs 8) | Sequential |
| D | 9 (needs 8) → 10 (needs 9) → 11 (needs 10) | Sequential |

**Total tasks:** 12
**Critical path:** Task 4 → Task 7 → Task 8 → Task 9 → Task 10 → Task 11
