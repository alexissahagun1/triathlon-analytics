# TibuAI — Triathlon Analytics Platform

## Overview

A Next.js monorepo providing advanced triathlon analytics for teams of 50+ athletes. Three-layer progressive depth UI (humano/curioso/nerd) plus a coach mode. Built to surpass TrainingPeaks, INSCYD, and WKO5 with AI-powered narrative explanations.

## Monorepo Structure

```
triathlon-analytics/
├── apps/
│   └── web/              # Next.js 16 app (App Router, Tailwind, Prisma)
├── packages/
│   ├── engine/           # Core analysis: FIT parser + physiological models
│   └── narrative/        # AI narrative engine (3-layer depth via Claude API)
├── package.json          # Root — npm workspaces
└── SPEC.md               # Full design spec
```

## Packages

- **@triathlon/engine** — Parses FIT files and GoldenCheetah JSON. Runs `analyzeActivity()` to compute NP, TSS, power/HR zones, best efforts, W'bal, durability, L/R balance, decoupling, environment correction. Pure TypeScript, no external APIs.
- **@triathlon/narrative** — Generates AI-powered analysis text in 3 layers: humano (plain language), curioso (educated athlete), nerd (sports science). Uses Anthropic Claude API. Includes coach mode with structured flags.
- **apps/web** — Next.js 16 frontend + API routes. Prisma 7 ORM with SQLite (dev) via `@prisma/adapter-better-sqlite3`. Handles file upload, athlete CRUD, team overview, activity analysis.

## Quick Start

```bash
npm install                          # Install all workspace deps + link packages
cd apps/web && npx prisma migrate dev  # Run DB migrations
npm run db:seed                      # Seed test data (Muru, 67.5kg, FTP 280)
npm run dev                          # Start dev server on :3000
```

## Key Commands

```bash
# From repo root:
npm run dev                          # Start Next.js dev server
npm test                             # Run all workspace tests
npm run test:engine                  # Run engine tests only

# From apps/web:
npm run db:migrate                   # Run Prisma migrations
npm run db:seed                      # Seed database
npm run db:reset                     # Reset database
npm run build                        # Production build
npm run lint                         # ESLint
```

## API Routes (apps/web)

- `POST /api/activities/upload` — Upload FIT/JSON file, parse + analyze + store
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
- **ORM:** Prisma 7 with driver adapters (`better-sqlite3` for dev)
- **AI:** Anthropic Claude API (via `@anthropic-ai/sdk`)
- **Testing:** Vitest
- **Package manager:** npm (NOT pnpm)

## Environment Variables (apps/web/.env)

```
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY=sk-...        # Required for narrative generation
GARMIN_CONSUMER_KEY=...          # Future: Garmin OAuth
GARMIN_CONSUMER_SECRET=...       # Future: Garmin OAuth
```
