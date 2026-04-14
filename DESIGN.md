# TibuAI Design System

> Premium triathlon analytics platform. The brand is the canvas — the athlete's data brings the color.

## Visual Theme / Atmosphere

Athletic precision meets clean technology. Rapha's editorial confidence, Linear's composure, Strava's accessibility. Not a dashboard — an experience. Not AI slop — intentional craft.

Monochrome base. Color comes from data only (swim/bike/run). One accent: coral. The brand recedes, the athlete advances.

Keywords: precision, endurance, clarity, science, accessibility, triathlon

## Color Palette

### Brand
- **Coral Accent** `#D45B45` — CTAs, links, "AI" in logo. The ONLY brand color. Use sparingly.
- **Coral Hover** `#C04A36` — Darker for hover/active states

### Neutrals (Light Mode — Default)
- **Background** `#FAFAF9` — Warm off-white, never pure white
- **Surface** `#FFFFFF` — Cards, panels, elevated content
- **Surface Muted** `#F5F5F4` — Section alternates, input backgrounds
- **Border** `#E7E5E4` — Subtle, warm gray
- **Text Primary** `#1C1917` — Near-black, warm. Headlines and body.
- **Text Secondary** `#78716C` — Labels, captions, metadata
- **Text Muted** `#A8A29E` — Placeholders, disabled

### Neutrals (Dark Mode — Toggle)
- **Background** `#0C0E14` — Deep navy-black, NOT pure black
- **Surface** `#161820` — Cards
- **Border** `#2A2D35`
- **Text Primary** `#E8E5E0` — Warm white
- **Text Secondary** `#8B8580`

### Sport Colors (data only — never in brand/UI chrome)
- **Swim** `#0284C7` (light) / `#38BDF8` (dark) — Water blue
- **Bike** `#16A34A` (light) / `#4ADE80` (dark) — Road green
- **Run** `#EA580C` (light) / `#FB923C` (dark) — Effort orange

### Semantic
- **Positive** `#059669` (light) / `#34D399` (dark)
- **Warning** `#D97706` (light) / `#FBBF24` (dark)
- **Danger** `#DC2626` (light) / `#F87171` (dark)

## Typography

### Families
- **Display/Headlines**: Barlow Condensed, 700 weight, uppercase, letter-spacing 0.04em
- **Body/UI**: Fira Sans, 300-600 weight
- **Data/Metrics**: JetBrains Mono, 400-600 weight, tabular-nums, letter-spacing -0.02em

### Scale
| Token | Size | Weight | Line Height | Use |
|-------|------|--------|-------------|-----|
| display-xl | 72px / 4.5rem | 700 | 0.95 | Hero headline |
| display-lg | 48px / 3rem | 700 | 0.95 | Section headings |
| display-md | 32px / 2rem | 700 | 0.95 | Sub-headings |
| body-lg | 18px / 1.125rem | 300 | 1.6 | Intro text, descriptions |
| body | 14px / 0.875rem | 400 | 1.6 | Body text |
| body-sm | 13px / 0.8125rem | 400 | 1.5 | Secondary text |
| caption | 11px / 0.6875rem | 500 | 1.4 | Labels, metadata |
| data-xl | 48px / 3rem | 600 | 1.2 | Hero metrics (237W) |
| data-lg | 24px / 1.5rem | 600 | 1.2 | Card metrics |
| data | 13px / 0.8125rem | 400 | 1.3 | Table data, sparklines |
| data-sm | 10px / 0.625rem | 400 | 1.2 | Axis labels, tooltips |

## Spacing & Layout

### Base Unit
4px grid. All spacing is a multiple of 4.

### Scale
| Token | Value | Use |
|-------|-------|-----|
| space-1 | 4px | Tight gaps (icon to label) |
| space-2 | 8px | Compact spacing |
| space-3 | 12px | Default gap |
| space-4 | 16px | Card padding (mobile) |
| space-6 | 24px | Card padding (desktop) |
| space-8 | 32px | Section gap |
| space-12 | 48px | Section padding (mobile) |
| space-16 | 64px | Section padding (desktop) |
| space-20 | 80px | Section padding (xl) |

### Container
- Max width: 1152px (72rem)
- Horizontal padding: 16px (mobile), 24px (tablet), 32px (desktop)

### Grid
- 12-column on desktop
- Stack to single column below 768px
- Gap: 1px (divider style) or 16-24px (card style)

## Component Styles

### Buttons
- **Primary CTA**: `bg: coral #D45B45`, `text: white`, `border-radius: 9999px` (full round), `padding: 14px 32px`, `font: Fira Sans 14px 400`
- **Hover**: `scale(1.05)`, subtle glow `box-shadow: 0 0 16px rgba(212,91,69,0.15)`
- **Secondary**: `bg: transparent`, `border: 1px solid border-color`, `text: text-primary`, same radius/padding
- **No gradient buttons. Ever.**

### Cards / Surfaces
- `bg: surface`, `border: 1px solid border-color`, `border-radius: 8px`, `padding: 24-32px`
- No shadow by default. Subtle shadow on hover: `0 4px 24px rgba(0,0,0,0.06)`
- **No cards wrapping cards. No nested elevation.**

### Interactive Metrics (3-Layer System)
- **Layer 1 (Humano)**: Visible by default. Fira Sans body text explaining the metric in plain Spanish.
- **Layer 2 (Curioso)**: Clickable terms with `border-bottom: 1px dashed coral`. Expands inline (no modals, no popups). Smooth `fadeUp 0.3s` animation.
- **Layer 3 (Nerd)**: Collapsible section. JetBrains Mono for formulas/raw data. Border-left accent line.

### Toggle (Explore/Pro)
- Pill shape with sliding background indicator
- `transition: 300ms cubic-bezier(0.4, 0, 0.2, 1)`
- Active tab: `bg: text-primary`, `text: background`

### Tables (Coach/Pro Mode)
- No zebra striping. Use `border-bottom: 1px solid border-color` between rows.
- Flag dots: 6px circles — green (ok), coral (watch), red (alert)
- Sparklines: 1px stroke, 24px wide inline SVG

## Elevation

### Shadows (Light Mode)
- **None** (default): No shadow on cards
- **Hover**: `0 4px 24px rgba(0,0,0,0.06)`
- **Elevated**: `0 8px 32px rgba(0,0,0,0.08)` — modals, dropdowns only

### Shadows (Dark Mode)
- **Hover**: `0 4px 24px rgba(0,0,0,0.3)`
- **Elevated**: `0 8px 32px rgba(0,0,0,0.4)`

### No glassmorphism. No blur on cards. No frosted glass effects.

## Responsive Behavior

| Breakpoint | Width | Behavior |
|------------|-------|----------|
| Mobile | < 640px | Single column, tighter padding, stacked cards |
| Tablet | 640-1023px | 2-column grids, medium padding |
| Desktop | 1024px+ | Full layout, max-width container |

- Mobile-first: design for 375px, then enhance
- Touch targets: minimum 44px on mobile
- Charts: full-width on mobile, side-by-side on desktop

## Animation

### Principles
- Purposeful only — every animation communicates, none decorates
- `prefers-reduced-motion: reduce` — disable all animations
- GPU-composited only: transform, opacity, clip-path. Never animate width/height/top/left.

### Easing
- **Reveals**: `expo.out` (fast start, elegant deceleration)
- **Interactive**: `back.out(1.2)` (slight overshoot = physical)
- **Numbers landing**: `elastic.out(1, 0.3)` (bouncy, satisfying)
- **Default transitions**: `200ms ease` for hover states

### Scroll
- Smooth scroll via Lenis (2KB)
- GSAP ScrollTrigger for scroll-driven animations
- Scrub value: `0.5` for most, `1` for slow reveals

### Techniques Used
- SplitText char/word reveals on headings
- Clip-path geometric reveals on content blocks
- Stagger from center (not sequential left-to-right)
- Number counters with locale formatting
- SVG strokeDashoffset for drawing charts on scroll
- Magnetic hover on CTAs

## Do's and Don'ts

### Do
- Use monochrome as the default. Let data bring color.
- Use Barlow Condensed uppercase for all headings — it's the brand voice.
- Use JetBrains Mono for any number or metric display.
- Explain every metric in plain Spanish (Mexican). Layer 1 first.
- Use sport colors (swim/bike/run) only when showing sport-specific data.
- Keep generous whitespace. If it feels empty, it's probably right.

### Don't
- Use gradients on backgrounds or buttons (especially blue-to-purple).
- Use cards wrapping cards. Keep hierarchy flat.
- Use emoji as icons. Use inline SVGs with consistent 1.5px stroke.
- Use stock photography except as heavily blurred/desaturated textures.
- Use cyan as an accent color (AI slop signal).
- Use generic copy ("Unlock the power of...", "Seamlessly integrate...").
- Add decorative animation that serves no communication purpose.
- Use shadcn/ui default styling. Radix primitives only, custom styled.

## AI Agent Instructions

When generating UI for TibuAI:

1. **Read this file first.** All color, typography, and spacing decisions come from here.
2. **Light mode is default.** Dark mode uses `.dark` class on html.
3. **The accent coral `#D45B45` is used ONLY for**: CTA buttons, links, the "AI" in the logo, flag dots, and active metric highlights. Nothing else.
4. **Every metric needs 3 layers.** Don't show raw data without explanation. Don't show explanation without the option to see raw data.
5. **Spanish (Mexican) for all user-facing text.** Technical terms (NP, TSS, IF) stay in English but always have a Spanish explanation available.
6. **No generic patterns.** Before generating a card grid, ask: "Is there a more intentional way to show this?" Usually there is.
7. **Performance matters.** Dynamic import heavy components. Use `content-visibility: auto` below the fold. Cap `devicePixelRatio` at 2 for canvas.
