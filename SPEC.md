# Triathlon Analytics Platform — Design Spec

## Vision

A Next.js web platform that gives triathlon teams (50+ athletes) analysis tools more advanced than TrainingPeaks, INSCYD, and WKO5 combined — presented in 3 layers of progressive depth so a beginner understands it as well as a sports scientist.

**Core differentiator:** Every metric is explained in human language. The platform teaches you while you review your own data — not through quizzes or courses, but by making the explanation available when you want it and invisible when you don't.

---

## Users & Access

- **Team of ~50 athletes** (triathletes — swim/bike/run)
- **Coach/entrenador** — studied sports science, uses technical terminology daily
- **Open access model:** everyone sees everyone's data
- **Two view modes:**
  - **Athlete mode** (default) — 3-layer progressive depth (humano/curioso/nerd)
  - **Coach mode** — technical terminology used freely (Pw:HR, CTL, VLamax, etc.) with tooltips as reminders, NOT as education. Assumes the coach knows the concepts but may need a quick refresher on a specific abbreviation.

---

## Data Sources

1. **Garmin Connect API** — primary, automatic sync per athlete
2. **FIT file upload** — manual fallback for any device
3. **CORE sensor data** — temperature/heat strain (via FIT fields)
4. **HRV morning readings** — manual entry or device sync

---

## The 3-Layer Progressive Depth System

Every metric, chart, and insight has 3 layers. The default is always Layer 1.

| Layer | Name | What it shows | Example (Decoupling) |
|---|---|---|---|
| 1 | **Humano** | Plain language insight, zero jargon | "Tu motor aerobico se canso — perdiste 9.4% de eficiencia en la segunda mitad" |
| 2 | **Curioso** | Expandable inline explanation + visual | Clickable "motor aerobico" expands to show heart pumping harder for same power, with simple animation |
| 3 | **Nerd** | Raw numbers, formulas, paper references | Pw:HR 9.4%, NP/HR ratio 1.65 vs 1.49, cite Coggan & Allen |

### Coach Mode (Vista Entrenador)

Separate view for the coach who studied sports science. NOT a 4th layer — a different mode entirely.

| Aspect | Athlete Mode | Coach Mode |
|---|---|---|
| Default language | Layer 1 (humano) | Technical terms directly (NP, TSS, Pw:HR, VLamax) |
| Tooltips | Educational (Layer 2 explanations) | Quick reminders — 1-line definition, not a lesson |
| Dashboard focus | "How am I doing?" | "Who needs attention?" — flags, alerts, comparisons |
| Activity view | Narrative-first ("lo bueno/mejorable/peor") | Data-first — tables, charts, raw metrics front and center |
| Team view | Social — see teammates | Analytical — load monitoring, injury risk flags, periodization compliance |
| Extra features | None | Batch athlete comparison, load prescription tools, periodization calendar, CSV export of metrics |

**Coach mode is toggled in settings** (not per-page). When active:
- All metrics show their technical abbreviations: NP, IF, TSS, CTL, ATL, TSB, Pw:HR, EF, VI, W'bal, VLamax, FatMax, MLSS, DFA α1
- Hovering any abbreviation shows a **1-line tooltip reminder** (e.g., "Pw:HR — Aerobic decoupling, compares efficiency first half vs second half. <5% = good aerobic base")
- The "lo bueno/mejorable/peor" narrative is replaced by a structured metrics table with red/yellow/green flags
- Team view shows a triage dashboard: who's fatigued, who's at injury risk, who's peaking

**Key UX principles:**
- Layer 1 is ALWAYS the default for athlete mode. Never force depth.
- Layer 2 expands inline (no popups, no modals). Subtle visual cue (underline, slight color).
- Layer 3 is a collapsible section at the bottom or a toggle.
- Once someone has seen a Layer 2 explanation, they can dismiss it permanently (localStorage).
- Coach mode assumes expertise — never condescending, just efficient.

---

## Physiological Models — Core Engine

### Tier 1: Models NO consumer platform has (our differentiators)

1. **Durability Index (Spragg & Leo, 2023-2025)**
   - Compare MMP curve from first third vs last third of long rides/runs
   - Output: % decay at key durations (5s, 1min, 5min, 20min)
   - Paper: Spragg, Leo & Swart, MSSE 2023; Maunder et al., Sports Medicine 2021

2. **DFA alpha1 — Automatic threshold detection**
   - Detrended Fluctuation Analysis of RR intervals
   - alpha1 = 0.75 → aerobic threshold (VT1/LT1)
   - alpha1 = 0.50 → anaerobic threshold (VT2/LT2)
   - Requires RR intervals from FIT file (Garmin HRM-Pro, HRM-200, WHOOP with BLE)
   - Paper: Reliability ICC 0.87-0.97 (PMC 2024)

3. **Busso Non-Linear Fitness-Fatigue Model**
   - Variable time constants — fatigue coefficient depends on accumulated recent training
   - Replaces fixed CTL=42d / ATL=7d with individualized decay
   - Paper: Busso, MSSE 2003

4. **Kalman Filter FFM**
   - Uses each new performance data point as feedback to update fitness/fatigue estimates
   - Auto-individualizes the model over time
   - Paper: Pfeiffer & Hohmann, Int J Comp Sci Sport 2012

5. **Lactate Curve Estimation (INSCYD-style, without blood draws)**
   - From CP, W', Pmax, and HR data → estimate VLamax
   - Model interaction VO2max x VLamax → simulate lactate curve
   - Estimate FatMax, MLSS, carb/fat oxidation rates per zone
   - Base: Mader bioenergetic model (EJAP 2003)

6. **Morton Hydraulic W'bal Model**
   - Two-tank analogy (anaerobic + aerobic) with variable reconstitution
   - More accurate than Skiba W'bal for intermittent efforts
   - Paper: Morton, based on CP concept

7. **L/R Asymmetry Dynamic Tracking**
   - Not just average balance — how it changes with accumulated fatigue/TSS
   - Detect compensation patterns over ride duration
   - Relevant for injury prevention (e.g., knee issues from PCO asymmetry)

8. **Brick Effect Modeling (Triathlon-specific)**
   - Model the bike-to-run transition penalty
   - Track stabilization distance (avg ~679m) and how it improves with training
   - Paper: PMC 2022; Millet & Vleck, Sports Medicine 2000

9. **Running Form Degradation Score**
   - Composite of GCT + vertical oscillation + step length (normalized)
   - Step length is best predictor of marathon "wall" (PMC 2025)
   - Requires running dynamics data (Garmin HRM-Pro/Run, Stryd)

10. **CdA Estimation from Field Data**
    - Martin (1998) model: P = P_aero + P_rolling + P_gravity
    - With power + speed + GPS + slope + weight + wind (weather API) → estimate CdA
    - Track aero position changes over time

11. **Heat Strain / Altitude Auto-Correction**
    - Altitude: Peronnet model (~1% power loss per 300m)
    - Heat: degradation model using temperature sensor data
    - Correct Edge 540 sensor overestimate (+4-6C)
    - Paper: Racinais et al., BJSM 2015; Garvican-Lewis 2016

12. **Glycogen Depletion Estimation**
    - Using estimated VLamax + VO2max → carb oxidation rate per zone
    - Model cumulative glycogen expenditure during activity
    - Predict "when the tank hits empty" retroactively

13. **HRV-Guided + FFM Integration**
    - Morning HRV (rMSSD + 7-day CV) feeds into Busso model
    - Adjusts fitness/fatigue time constants based on autonomic state
    - Paper: Plews et al., Sports Medicine 2013

14. **Injury Risk Prediction (ML)**
    - ACWR with EWMA + monotony + strain + HRV + sleep
    - Flag when athlete enters high-risk zone
    - Paper: EWMA ACWR (ResearchGate 2016)

15. **Polarized Distribution Auto-Classification**
    - Classify each activity into Z1/Z2/Z3 using DFA alpha1 or HR/power zones
    - Weekly/monthly Time in Zone Distribution (TID)
    - Compare to Seiler 80/20 recommendation
    - Paper: Seiler 2010 (IJSPP); Stoggl & Sperlich 2014

16. **Fat Oxidation Rate (FatMax) Tracking**
    - From VLamax + VO2max model → estimate grams/min fat oxidation at each intensity
    - Track FatMax zone longitudinally as aerobic fitness improves

### Tier 2: Standard metrics (must-have baseline)

- NP, TSS, IF, VI (Coggan)
- W'bal (Skiba integral + differential)
- PMC: CTL, ATL, TSB (classic Banister)
- Critical Power / W' from power-duration curve
- Power zones (7-zone Coggan)
- HR zones (5-zone Karvonen or %HRmax)
- Pace zones (running)
- CSS (Critical Swim Speed)
- SWOLF analysis
- Efficiency Factor (EF) and Aerobic Decoupling (Pw:HR)
- Training Monotony and Strain (Foster)
- Best efforts / MMP curve
- Cadence distribution
- Power/HR/Cadence distributions

---

## Views / Pages

### 1. Activity Analysis (single workout)
- **Map** with route, colored by power/HR/pace/elevation
- **Time-series chart** with overlay of up to 5 channels (power, HR, cadence, elevation, temperature, DFA alpha1, W'bal, L/R balance)
- **Laps/Intervals table** with per-lap metrics
- **Summary cards** with key metrics (each with 3-layer depth)
- **Narrative analysis** — LLM-generated "Lo bueno / Lo mejorable / Lo peor" using all computed metrics as input
- **Zone distributions** (power, HR, pace) — bar charts
- **MMP curve** for this activity vs all-time
- **Durability chart** — MMP first third vs last third
- **W'bal chart** over time
- **L/R balance over time** (if available)
- **Scatter plots** (power vs cadence, power vs HR, etc.)
- **Glycogen depletion estimate** (if model calibrated)
- **CdA estimate** (bike activities with power + speed + GPS)

### 2. Athlete Dashboard
- **PMC chart** (CTL/ATL/TSB) — classic + Busso non-linear toggle
- **Fitness history** — MMP evolution over time at key durations
- **Calendar** — monthly view with activity cards (swim/bike/run icons)
- **Durability trend** — how durability index changes over weeks
- **Threshold tracking** — DFA alpha1 detected VT1/VT2 over time
- **Training distribution** — weekly TID pie/bar chart vs polarized target
- **Injury risk gauge** — ACWR + monotony
- **HRV trend** — morning rMSSD + 7-day CV
- **VLamax / FatMax trends** — metabolic profile evolution
- **Recent activities list** with quick summaries

### 3. Team View
- **Athlete grid** — all 50 athletes with key stats (CTL, form, last activity, injury risk)
- **Rankings** — sortable by any metric (FTP, W/kg, durability, VO2max est.)
- **Comparisons** — overlay MMP curves, PMC charts, or activity data for 2+ athletes
- **Group rides** — detect who rode together, compare same-route performance
- **Team calendar** — all athletes' activities in one view

### 4. Settings / Profile
- Garmin Connect OAuth flow
- FIT file upload
- Personal zones configuration
- Weight / FTP / CP / W' manual entry (with auto-detection)
- Notification preferences

---

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Charts:** Recharts or Visx (evaluate)
- **Maps:** Mapbox GL JS or Leaflet
- **Database:** PostgreSQL (Supabase or self-hosted)
- **Auth:** NextAuth.js or Clerk
- **FIT parsing:** fit-file-parser (npm) or custom
- **LLM:** Claude API (Anthropic SDK) for narrative generation
- **Weather API:** Open-Meteo (free, for wind/temp correction)
- **Garmin API:** Garmin Connect IQ / Health API
- **Deployment:** Vercel

---

## Sub-Project Decomposition

| # | Sub-project | Depends on | Deliverable |
|---|---|---|---|
| 1 | **Core Engine** | Nothing | TypeScript library: FIT parsing + all physiological models + metric calculations |
| 2 | **Database & API** | 1 | PostgreSQL schema, Next.js API routes, Garmin sync |
| 3 | **Activity View** | 1, 2 | Single activity page with all charts and 3-layer narrative |
| 4 | **Athlete Dashboard** | 1, 2 | Personal dashboard with PMC, trends, calendar |
| 5 | **Team View** | 2, 4 | Team grid, rankings, comparisons |
| 6 | **Auth & Onboarding** | 2 | User accounts, Garmin OAuth, profile setup |
| 7 | **Narrative Engine** | 1 | Claude API integration for LLM analysis generation |

**Build order:** 1 → 2 → 6 → 7 → 3 → 4 → 5

---

## Pain Points We Solve (verified from user research)

| Competitor Pain Point | Our Solution |
|---|---|
| TrainingPeaks: "eyes bleed" UI, no innovation in 5 years | Modern Next.js UI, 3-layer progressive depth |
| Intervals.icu: "overwhelming UI", popup hell, no mobile app | Clean mobile-first design, inline expansions |
| Strava: superficial analysis, features behind paywall | Deep analysis as core product |
| WHOOP: inaccurate data, useless strain score, subscription trap | Transparent metrics with paper citations |
| All: metrics without explanation | Every metric explained in human language |
| All: no durability tracking | Durability Index as first-class metric |
| All: no automatic threshold detection | DFA alpha1 integrated |
| All: no metabolic modeling without lab | VLamax/FatMax estimation from field data |
| INSCYD: $$$, coach-only, no UI for athletes | Same models, free for team, beautiful UI |
| WKO5: desktop-only, ugly, no multi-sport | Web-based, mobile-first, swim/bike/run native |
