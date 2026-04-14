# TibuAI — Triathlon Analytics Platform

## Overview

A Next.js monorepo providing advanced triathlon analytics for teams of 50+ athletes. Three-layer progressive depth UI (humano/curioso/nerd) plus a coach mode. Built to surpass TrainingPeaks, INSCYD, and WKO5 with AI-powered narrative explanations.

## Monorepo Structure

```
triathlon-analytics/
├── apps/
│   └── web/              # Next.js 16 app (App Router, Tailwind, Supabase)
├── packages/
│   ├── engine/           # Core analysis: FIT parser + physiological models
│   └── narrative/        # AI narrative engine (3-layer depth via Claude API)
├── supabase/
│   ├── config.toml       # Supabase local config
│   ├── migrations/       # SQL migrations
│   └── seed.sql          # Seed data
├── package.json          # Root — npm workspaces
└── SPEC.md               # Full design spec
```

## Packages

- **@triathlon/engine** — Parses FIT files and GoldenCheetah JSON. Runs `analyzeActivity()` to compute NP, TSS, power/HR zones, best efforts, W'bal, durability, L/R balance, decoupling, environment correction. Pure TypeScript, no external APIs.
- **@triathlon/narrative** — Generates AI-powered analysis text in 3 layers: humano (plain language), curioso (educated athlete), nerd (sports science). Uses Anthropic Claude API. Includes coach mode with structured flags.
- **apps/web** — Next.js 16 frontend + API routes. Uses Supabase (PostgreSQL) for data storage. Handles file upload, athlete CRUD, team overview, activity analysis.

## Database

Uses **Supabase** (PostgreSQL) with the `@supabase/supabase-js` client. Schema tables:

- `teams` — team identity
- `athletes` — athlete profile, config (FTP, zones), `latest_metrics` JSONB for denormalized dashboard data
- `activities` — activity metadata + `metrics` JSONB (full engine output) + `narrative` JSONB
- `activity_samples` — samples stored separately (large, only fetched on detail page)

RLS is enabled with open-access policies (all team members see everything).

## Quick Start

```bash
npm install                          # Install all workspace deps + link packages
supabase start                       # Start local Supabase (requires Docker)
supabase db reset                    # Apply migrations + seed data
npm run dev                          # Start Next.js dev server on :3000
```

## Key Commands

```bash
# From repo root:
npm run dev                          # Start Next.js dev server
npm test                             # Run all workspace tests
npm run test:engine                  # Run engine tests only

# Supabase:
supabase start                       # Start local Supabase containers
supabase stop                        # Stop containers
supabase db reset                    # Reset DB, apply migrations + seed
supabase migration new <name>        # Create new migration
supabase db diff --local             # Diff local schema changes

# From apps/web:
npm run build                        # Production build
npm run lint                         # ESLint
```

## API Routes (apps/web)

- `POST /api/activities/upload` — Upload FIT/JSON file, parse + analyze + store (samples in separate table)
- `GET  /api/activities/[id]` — Activity with full metrics and samples
- `GET  /api/athletes` — List all athletes
- `POST /api/athletes` — Create athlete
- `GET  /api/athletes/[id]` — Athlete profile + recent activities
- `PATCH /api/athletes/[id]` — Update athlete config (FTP, weight, zones)
- `GET  /api/athletes/[id]/activities` — Paginated activity list
- `GET  /api/team/overview` — Coach dashboard: all athletes with CTL/ATL/TSB, injury risk, red flags
- `GET  /api/team/rankings` — Rankings by TSS, duration, distance
- `GET  /api/auth/garmin/[...]` — Garmin OAuth scaffold (not yet implemented)

## Tech Stack

- **Runtime:** Node.js, TypeScript (ESM)
- **Framework:** Next.js 16 (App Router, Turbopack)
- **Styling:** Tailwind CSS 4
- **Database:** Supabase (PostgreSQL) with `@supabase/supabase-js`
- **AI:** Anthropic Claude API (via `@anthropic-ai/sdk`)
- **Testing:** Vitest
- **Package manager:** npm (NOT pnpm)

## Environment Variables (apps/web/.env)

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321   # Local Supabase
SUPABASE_SERVICE_ROLE_KEY=...                       # From supabase start output
ANTHROPIC_API_KEY=sk-...                            # Required for narrative generation
GARMIN_CONSUMER_KEY=...                             # Future: Garmin OAuth
GARMIN_CONSUMER_SECRET=...                          # Future: Garmin OAuth
```
