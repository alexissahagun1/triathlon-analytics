# Security Review: TibuAI Triathlon Analytics Platform

## Summary
- Critical: 2 | High: 3 | Medium: 2 | Low: 2 | Info: 1

## Findings

### [CRITICAL] All API endpoints lack authentication (OWASP A01)

**Severity:** Critical
**Category:** A01 Broken Access Control
**Files:** All routes under `apps/web/src/app/(app)/api/`

#### Description
Every API endpoint in the application is completely unauthenticated. There are no middleware, `getServerSession()` calls, JWT verification, or any form of identity check. Anyone who can reach the server can:
- Upload arbitrary files to any athlete's account
- Read all athlete data, activities, and metrics
- Modify any athlete's profile (name, email, physiological config)
- Access the full team overview and rankings

#### Vulnerable Code
```typescript
// apps/web/src/app/(app)/api/activities/upload/route.ts
export async function POST(request: Request) {
  // No authentication check — anyone can upload
  const formData = await request.formData();
  ...
}
```

#### Recommended Fix
Implement authentication middleware (e.g., Supabase Auth, NextAuth, or Clerk). Every API route should verify the caller's identity and authorization:
```typescript
import { createServerClient } from '@supabase/ssr';
// Verify user session before processing
const { data: { user }, error } = await supabase.auth.getUser();
if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
```

---

### [CRITICAL] Server uses Supabase service role key for all operations (OWASP A01)

**Severity:** Critical
**Category:** A01 Broken Access Control
**File:** `apps/web/src/lib/supabase.ts:4`

#### Description
The Supabase client is initialized with `SUPABASE_SERVICE_ROLE_KEY`, which bypasses all Row Level Security (RLS) policies. This key has full admin access to the database. It is used for every operation — reads, writes, and deletes — meaning RLS policies defined in the migration are completely ineffective.

#### Vulnerable Code
```typescript
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
export const supabase = createClient(supabaseUrl, supabaseKey);
```

#### Recommended Fix
Use the anon key with user-scoped tokens for client-facing operations. Reserve the service role key only for server-side admin tasks (e.g., webhooks, cron jobs). Create a per-request Supabase client using the user's auth token so RLS policies are enforced.

---

### [HIGH] Error responses expose internal error details (OWASP A05)

**Severity:** High
**Category:** A05 Security Misconfiguration
**Files:** `apps/web/src/app/(app)/api/activities/upload/route.ts:105`, `apps/web/src/app/(app)/api/athletes/route.ts:58`

#### Description
Error responses include `details: String(err)` which exposes stack traces, SQL error messages, and internal implementation details to the client. This can reveal database schema, library versions, and internal logic to an attacker.

#### Vulnerable Code
```typescript
return NextResponse.json(
  { error: 'Failed to process file', details: String(err) },
  { status: 500 },
);
```

#### Recommended Fix
Log the full error server-side and return a generic message to the client:
```typescript
console.error('Upload error:', err);
return NextResponse.json(
  { error: 'Failed to process file' },
  { status: 500 },
);
```

---

### [HIGH] No file upload validation — size, type, or content (OWASP A04)

**Severity:** High
**Category:** A04 Insecure Design
**File:** `apps/web/src/app/(app)/api/activities/upload/route.ts:10-45`

#### Description
The upload endpoint accepts arbitrary files with no limits on:
- **File size:** No maximum size check; a multi-GB file would be loaded entirely into memory (`file.arrayBuffer()`), causing denial of service.
- **Content validation:** Only the filename extension is checked. A malicious file named `evil.fit` with arbitrary binary content would be passed to the parser, which could trigger unexpected behavior.
- **Rate limiting:** No rate limiting on uploads.

#### Vulnerable Code
```typescript
const file = formData.get('file') as File | null;
// Only checks filename extension, not actual content
if (filename.endsWith('.fit')) {
  const buffer = await file.arrayBuffer(); // Entire file loaded into memory
  activity = await parseFitFile(buffer);
}
```

#### Recommended Fix
- Enforce a maximum file size (e.g., 50MB for FIT files).
- Validate content type headers.
- Consider streaming the file instead of loading it entirely into memory.
- Add rate limiting per IP or user.

---

### [HIGH] RLS policies grant full open access (OWASP A01)

**Severity:** High
**Category:** A01 Broken Access Control
**File:** `supabase/migrations/001_initial_schema.sql:57-70`

#### Description
All tables have RLS enabled but with wide-open policies that allow any user to read and write everything. While this is documented as intentional ("open access for now"), it means that if the anon key is ever used or if the app is deployed publicly, the entire database is accessible to anyone with the Supabase URL and anon key.

#### Vulnerable Code
```sql
create policy "Open write" on athletes for all using (true);
create policy "Open write" on activities for all using (true);
```

#### Recommended Fix
Implement proper RLS policies scoped to team membership:
```sql
create policy "Team members can read" on athletes
  for select using (team_id in (select team_id from athletes where id = auth.uid()));
```

---

### [MEDIUM] No input validation on API request bodies (OWASP A03)

**Severity:** Medium
**Category:** A03 Injection
**Files:** `apps/web/src/app/(app)/api/athletes/route.ts:19`, `apps/web/src/app/(app)/api/athletes/[id]/route.ts:36`

#### Description
Request body data is accepted with no schema validation. While Supabase handles SQL parameterization, there is no validation of:
- Data types (e.g., `weight_kg` could be a string or negative number)
- String lengths (e.g., `name` could be megabytes of text)
- Email format validation
- Numeric ranges (e.g., `ftp` could be negative or impossibly high)

The PATCH endpoint uses an allowlist which is good, but the values themselves are not validated.

#### Recommended Fix
Use a validation library like Zod:
```typescript
const athleteSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().optional(),
  weight_kg: z.number().positive().max(300).optional(),
  ftp: z.number().int().positive().max(600).optional(),
  // ...
});
```

---

### [MEDIUM] JSON parsing of uploaded files without size limits (OWASP A04)

**Severity:** Medium
**Category:** A04 Insecure Design
**File:** `apps/web/src/app/(app)/api/activities/upload/route.ts:37-39`

#### Description
JSON files are read entirely into memory as text, then parsed with `JSON.parse()`. A malicious user could upload a multi-GB JSON file, causing memory exhaustion and denial of service. Additionally, deeply nested JSON structures can cause stack overflow during parsing.

#### Vulnerable Code
```typescript
const text = await file.text();
const json = JSON.parse(text);
activity = parseGCJson(json);
```

#### Recommended Fix
Check file size before parsing, and consider using a streaming JSON parser for large files.

---

### [LOW] Garmin OAuth tokens stored in plaintext JSONB (OWASP A02)

**Severity:** Low
**Category:** A02 Cryptographic Failures
**File:** `supabase/migrations/001_initial_schema.sql:23`

#### Description
The `garmin_tokens` column is a plaintext JSONB field. When OAuth is implemented, access/refresh tokens will be stored without encryption. If the database is compromised, these tokens grant access to athletes' Garmin accounts.

#### Recommended Fix
Encrypt OAuth tokens at rest using `pgcrypto` or application-level encryption before storing in the database.

---

### [LOW] No security headers configured (OWASP A05)

**Severity:** Low
**Category:** A05 Security Misconfiguration
**File:** `apps/web/next.config.ts`

#### Description
The Next.js configuration does not set any security headers. Missing headers include:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security`
- `Content-Security-Policy`
- `Referrer-Policy`

#### Recommended Fix
Add security headers in `next.config.ts`:
```typescript
const nextConfig: NextConfig = {
  headers: async () => [{
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
};
```

---

### [INFO] No CORS configuration — relies on Next.js defaults

**Severity:** Info
**Category:** A05 Security Misconfiguration

#### Description
No explicit CORS configuration is set. Next.js API routes default to same-origin only, which is secure. However, when the app is deployed with a separate frontend or mobile app, CORS will need explicit configuration. This is noted for future awareness.

## Passed Checks
- No hardcoded production secrets found (`.env.local` contains local Supabase keys only, both `.env` files are gitignored)
- No `dangerouslySetInnerHTML` usage
- No `eval()`, `exec()`, or `Function()` calls
- No raw SQL — all queries use Supabase ORM (parameterized)
- No `subprocess` or shell execution
- npm audit clean (0 vulnerabilities)
- localStorage used only for UI preferences (mode/theme), not tokens or secrets
- File upload checks extension type (though content validation is missing)
- PATCH endpoint uses field allowlist to prevent mass assignment
