# TibuAI Design System

## 1. Visual Theme & Atmosphere

TibuAI is a triathlon analytics platform that channels the precision of sports science into a digital experience athletes actually enjoy using. The design operates on a principle of **editorial monochrome**: strip the UI back to warm black, warm white, and a single coral accent so that the athlete's data — their power curves, heart rate zones, route maps, and performance metrics — carries all the visual energy. The brand is the canvas. The data is the paint.

The UI disappears into warm neutrals (`#1C1917` text, `#FAFAF9` background), allowing sport-specific color (swim blue, bike green, run orange) to appear exclusively when representing actual training data. When color does appear in the chrome, it's almost always the coral accent (`#D45B45`) — reserved strictly for CTAs, the "AI" in the wordmark, and metric flags. This restraint creates a visual paradox: the most colorful screens in the app are the ones showing the richest data, because all vibrancy comes from the athlete's performance rather than interface decoration.

The typography system carries TibuAI's dual personality. Massive uppercase headlines in Barlow Condensed 700 — a tight, athletic condensed sans with 0.95 line-height — punch through sections like a race bib number. Below the headlines, Fira Sans handles body text with light-weight (300) elegance and comfortable 1.6 line-height. For data, JetBrains Mono provides the clinical precision that sports scientists expect — tabular figures that align, monospace rhythm that scans fast. This three-font split mirrors TibuAI's brand promise: athletic confidence meets scientific depth meets human accessibility.

The 3-Layer System is TibuAI's core UX innovation. Every metric exists at three depths: Layer 1 (Humano) explains in plain Spanish what happened; Layer 2 (Curioso) expands inline with a friendly analogy; Layer 3 (Nerd) reveals raw formulas and paper references. The athlete never sees complexity they didn't ask for. The coach toggles to Pro mode and gets everything at once.

**Key Characteristics:**
- Monochromatic UI (warm black/warm white/warm grays) where athlete data is the only color source
- Massive uppercase condensed headings (72px, line-height 0.95) that anchor each section
- Three-font system: Barlow Condensed (athletic display), Fira Sans (human body), JetBrains Mono (scientific data)
- Single brand accent: Coral `#D45B45` — used only for CTAs, links, "AI" in logo, and metric flags
- Flat elevation model — no card shadows by default; depth through border and background shifts only
- 3-Layer progressive depth on every metric (Humano → Curioso → Nerd)
- Two modes: Explore (athlete-friendly narrative) and Pro (coach-level data density)
- Sport colors (swim/bike/run) appear exclusively in data visualizations, never in UI chrome
- Photo collages only as heavily blurred/desaturated textures — the product is the visual, not stock photography

## 2. Color Palette & Roles

### Brand Accent

- **Coral** (`#D45B45`): The singular brand color. Used for: primary CTA backgrounds, text links, "AI" in logo wordmark, flag dots on flagged metrics, active states on interactive elements. This is deliberately NOT blue, NOT purple, NOT cyan — those are AI slop signals. Coral evokes dawn — when triathletes train.
- **Coral Hover** (`#C04A36`): Darkened for hover/pressed states on CTAs
- **Coral Active** (`#A83D2E`): Pressed/active state
- **Coral Dim** (`rgba(212, 91, 69, 0.12)`): Subtle backgrounds for selected/active metrics
- **Coral Glow** (`rgba(212, 91, 69, 0.15)`): Box-shadow glow on CTA hover

### Neutrals — Light Mode (Default)

- **Background** (`#FAFAF9`): Primary page canvas. Warm off-white, deliberately not pure `#FFFFFF` — creates a fractionally softer reading experience.
- **Surface** (`#FFFFFF`): Cards, panels, modals, elevated containers
- **Surface Muted** (`#F5F5F4`): Input backgrounds, section alternates, skeleton placeholders
- **Border Primary** (`#E7E5E4`): Card borders, section dividers, table rows
- **Border Subtle** (`#F0EFED`): Lightest divider, barely-there separators
- **Text Primary** (`#1C1917`): All headings, body text, navigation links. Warm near-black.
- **Text Secondary** (`#78716C`): Labels, descriptions, captions, metadata, timestamps
- **Text Muted** (`#A8A29E`): Placeholders, disabled text, tertiary information
- **Text Disabled** (`#D6D3D1`): Inactive elements, unavailable options

### Neutrals — Dark Mode (Toggle via `.dark` class)

- **Background** (`#0C0E14`): Deep navy-black. NOT pure `#000000` — has a subtle blue undertone that feels warmer than standard dark mode.
- **Surface** (`#161820`): Cards, elevated content
- **Surface Muted** (`#1E2028`): Input backgrounds, alternates
- **Border Primary** (`#2A2D35`): Card borders, dividers
- **Border Subtle** (`#1F2129`): Subtle separators
- **Text Primary** (`#E8E5E0`): Warm white text
- **Text Secondary** (`#8B8580`): Labels, metadata
- **Text Muted** (`#5A5550`): Placeholders, disabled

### Sport Colors (Data Visualization Only)

These NEVER appear in UI chrome (buttons, borders, backgrounds). They exist exclusively inside charts, metrics, and data-specific contexts.

| Sport | Light Mode | Dark Mode | Use |
|-------|-----------|-----------|-----|
| Swim | `#0284C7` | `#38BDF8` | Swimming activities, swim metrics, water contexts |
| Bike | `#16A34A` | `#4ADE80` | Cycling activities, power data, route maps |
| Run | `#EA580C` | `#FB923C` | Running activities, pace data, run metrics |

### Data Channel Colors (Charts)

| Channel | Light Mode | Dark Mode | Use |
|---------|-----------|-----------|-----|
| Power | `#D45B45` | `#E07055` | Wattage data (shares coral accent) |
| Heart Rate | `#DC2626` | `#F87171` | HR data |
| Cadence | `#7C3AED` | `#A78BFA` | RPM data |
| Elevation | `#16A34A` | `#4ADE80` | Altitude/climbing |
| Temperature | `#EA580C` | `#FB923C` | Heat data |
| Speed | `#D97706` | `#FBBF24` | Velocity |

### Semantic Colors

| State | Light Mode | Dark Mode | Use |
|-------|-----------|-----------|-----|
| Positive | `#059669` | `#34D399` | "Lo bueno", improvements, good flags |
| Positive Dim | `rgba(5, 150, 105, 0.10)` | `rgba(52, 211, 153, 0.12)` | Positive backgrounds |
| Warning | `#D97706` | `#FBBF24` | "Lo mejorable", caution flags |
| Warning Dim | `rgba(217, 119, 6, 0.10)` | `rgba(251, 191, 36, 0.12)` | Warning backgrounds |
| Danger | `#DC2626` | `#F87171` | "Lo peor", alert flags, injury risk |
| Danger Dim | `rgba(220, 38, 38, 0.10)` | `rgba(248, 113, 113, 0.12)` | Danger backgrounds |

### Gradient System

TibuAI avoids UI gradients entirely. When gradients appear, they are functional:
- **Route maps**: Line gradient from sport color at start to coral at end, representing effort progression
- **Photo overlays**: Transparent-to-background gradients over hero photo strips for text legibility
- **Chart area fills**: 10-20% opacity fill under chart lines, fading to transparent at bottom

No decorative gradients. No blue-to-purple. No rainbow. No mesh. The flat color system IS the brand.

## 3. Typography Rules

### Font Families

**Display:** Barlow Condensed (Google Fonts)
- Weight: 700 (Bold) exclusively
- Transform: uppercase always
- Used for: section headings, hero headlines, stat labels, feature titles
- Letter-spacing: 0.04em
- Never used below 18px — it's exclusively a display face

**Body:** Fira Sans (Google Fonts)
- Weights: 300 (Light) for body text, 400 (Regular) for UI text, 500 (Medium) for emphasized text, 600 (Semi-bold) for strong labels
- Used for: paragraphs, descriptions, buttons, navigation, form labels, Layer 1 narrative text
- The light weight (300) is the signature — gives body text an elegant, editorial quality

**Data:** JetBrains Mono (Google Fonts)
- Weights: 400 (Regular) for data, 500 (Medium) for emphasized data, 600 (Semi-bold) for hero metrics
- Used for: all numbers, metrics, chart labels, axis ticks, sparklines, Layer 3 formulas, code references
- `font-variant-numeric: tabular-nums` always — numbers must align in columns
- Letter-spacing: -0.02em (tighter for dense data)

### Type Scale

| Role | Font | Size | Weight | Line Height | Letter Spacing | Use |
|------|------|------|--------|-------------|----------------|-----|
| Display XL | Barlow Condensed | 72px | 700 | 0.95 | 0.04em | Hero headline only |
| Display LG | Barlow Condensed | 48px | 700 | 0.95 | 0.04em | Section headings |
| Display MD | Barlow Condensed | 32px | 700 | 0.95 | 0.04em | Sub-section headings |
| Display SM | Barlow Condensed | 18px | 700 | 1.0 | 0.06em | Feature titles, labels, category headers |
| Body LG | Fira Sans | 18px | 300 | 1.6 | 0 | Intro paragraphs, section descriptions |
| Body | Fira Sans | 14px | 400 | 1.6 | 0 | Standard body text |
| Body SM | Fira Sans | 13px | 400 | 1.5 | 0 | Secondary text, captions |
| Body Medium | Fira Sans | 14px | 500 | 1.6 | 0 | Buttons, nav links, emphasized text |
| Caption | Fira Sans | 11px | 500 | 1.4 | 0.02em | Metadata, timestamps, tiny labels |
| Data XL | JetBrains Mono | 48px | 600 | 1.1 | -0.02em | Hero metric numbers (237W) |
| Data LG | JetBrains Mono | 24px | 600 | 1.2 | -0.02em | Card-level metric values |
| Data | JetBrains Mono | 13px | 400 | 1.3 | -0.02em | Table data, inline metrics, sparkline labels |
| Data SM | JetBrains Mono | 10px | 400 | 1.2 | -0.01em | Chart axis labels, tooltips |
| Data XS | JetBrains Mono | 9px | 400 | 1.2 | 0 | Mini SVG annotations |

### Typography Principles

TibuAI's typography operates on intentional tension. The display layer — Barlow Condensed at 72px with a crushing 0.95 line-height in uppercase — is engineered to feel like a race finish banner: massive, condensed, impossible to scroll past. Below it, Fira Sans Light (300) provides an unexpected counterpoint: soft, readable, almost literary. This contrast is deliberate — it reflects the platform's promise that complex sports science can be presented with human grace. The data layer — JetBrains Mono — adds a third texture: clinical, precise, trustworthy. A sports scientist would recognize this font immediately. Together the three fonts create a rhythm: shout (Barlow) → explain (Fira) → prove (JetBrains).

Weight 300 (Light) dominates body text. This is unusual and intentional — most analytics platforms use 400 or 500, creating a dense, heavy feel. TibuAI's light body weight gives every paragraph an airiness that makes data-heavy pages feel breathable. When emphasis is needed, jump to 500 (Medium), never to bold (700) — that weight is reserved exclusively for Barlow Condensed headings.

## 4. Component Styles

### Buttons

**Primary CTA**
- Background: Coral (`#D45B45`)
- Text: White (`#FFFFFF`), Fira Sans 14px/500
- Border: none
- Border radius: 9999px (full pill)
- Padding: 14px 32px
- Hover: `scale(1.05)`, `box-shadow: 0 0 16px rgba(212,91,69,0.15)`, magnetic cursor attraction (20% of distance)
- Active: `scale(0.98)`, `box-shadow: none`
- Focus: `outline: 2px solid #D45B45`, `outline-offset: 3px`
- Transition: all 200ms ease
- CTA glow animation: subtle `box-shadow` pulse, 3s cycle, coral at 15% opacity

**Secondary (Outlined)**
- Background: transparent
- Text: Text Primary (`#1C1917`)
- Border: 1px solid Border Primary (`#E7E5E4`)
- Border radius: 9999px
- Padding: 14px 32px
- Hover: border darkens to `#78716C`, subtle `box-shadow: 0 4px 24px rgba(0,0,0,0.06)`
- Active: `scale(0.98)`

**Text Button**
- Background: none
- Text: Coral (`#D45B45`), Fira Sans 14px/400
- Border: none
- Padding: 0
- Hover: `opacity: 0.7`
- Used for: "¿Qué significa? →", "Ver datos crudos →", "← Volver"

**Disabled**
- Background: Surface Muted (`#F5F5F4`)
- Text: Text Disabled (`#D6D3D1`)
- Cursor: not-allowed
- No hover effect

**No gradient buttons. No shadow buttons. No 3D buttons. Ever.**

### Cards & Containers

- Background: Surface (`#FFFFFF`)
- Border: 1px solid Border Primary (`#E7E5E4`)
- Border radius: 8px
- Padding: 24px (desktop), 16px (mobile)
- Shadow: none by default
- Hover: `box-shadow: 0 4px 24px rgba(0,0,0,0.06)`, `scale(1.02)` on feature grid cells
- **No cards wrapping cards.** Hierarchy is flat — one level of containment maximum.
- **No background colors on cards** other than Surface white. Data provides the color.

### Interactive Metrics — The 3-Layer System

This is TibuAI's signature UX pattern. Every metric in the platform follows this structure:

**Layer 1 — Humano (Always Visible)**
- Fira Sans 14px/300, Text Primary
- Plain Spanish explanation of what the metric means
- Example: "Tu motor aeróbico se cansó — perdiste 9.4% de eficiencia en la segunda mitad"
- Clickable terms are underlined with `border-bottom: 1px dashed #D45B45`

**Layer 2 — Curioso (Expand Inline on Click)**
- Triggered by clicking a dashed-underline term in Layer 1
- Expands INLINE below the term — no modals, no popups, no tooltips
- Fira Sans 13px/300, Text Secondary
- Left border: 2px solid (color of the parent insight — positive/warning/danger)
- Animation: `fadeUp 0.3s ease-out` (opacity 0→1, translateY 8→0)
- Contains a friendly analogy, not a definition
- Example: "Tu corazón tuvo que bombear más fuerte para producir la misma potencia. Como un carro que gasta más gasolina por kilómetro conforme avanza el viaje."

**Layer 3 — Nerd (Collapsible Section)**
- Revealed by "Ver datos crudos →" text button
- JetBrains Mono 13px/400, Text Secondary
- Formulas, raw numbers, paper references
- Border-top: 1px solid Border Primary as separator
- Animation: slide down with `back.out(1.2)` easing — slight overshoot for physical feel
- Example: "Pw:HR 9.4% | NP/HR: 1a mitad 1.65, 2a mitad 1.49 | Ref: Coggan & Allen"

### Mode Toggle (Explore / Pro)

- Container: pill shape, Surface background, 1px Border Primary border
- Sliding background indicator: Text Primary bg, transitions with `cubic-bezier(0.4, 0, 0.2, 1)` at 300ms
- Active tab text: Background color (inverted)
- Inactive tab text: Text Secondary
- Touch target: minimum 44px height

### Tables — Pro/Coach Mode

- No zebra striping. Clean lines only.
- Row separator: `border-bottom: 1px solid Border Primary`
- Category headers: Barlow Condensed 9px/700, Text Secondary at 50% opacity, uppercase, 0.2em tracking
- Metric names: JetBrains Mono 10px/400, Text Secondary
- Values: JetBrains Mono 10px/400, Text Primary (or Coral if flagged)
- Flag dots: 6px circles — Positive green (ok), Coral (watch), Danger red (alert)
- Sparklines: inline SVG, 24px wide, 10px tall, 0.8px stroke, matching flag color
- Hover: subtle background highlight `rgba(text-primary, 0.04)`

### Inputs & Forms

- Background: Surface Muted (`#F5F5F4`)
- Border: 1px solid Border Primary (`#E7E5E4`)
- Border radius: 8px
- Font: Fira Sans 14px/400
- Padding: 12px 16px
- Focus: border shifts to Text Primary (`#1C1917`), `outline: 2px solid #D45B45`, `outline-offset: 2px`
- Error: border Danger (`#DC2626`)
- Placeholder: Text Muted (`#A8A29E`)
- Label: Fira Sans 13px/500, above input, with `htmlFor` attribute

### Navigation — Landing Page

- Background: transparent (scrolls with content)
- Height: ~60px
- Left: "TIBU" in Text Primary + "AI" in Coral, Barlow Condensed 20px/700
- Right: Primary CTA "Empieza gratis" (coral pill)
- No category links — single page scroll
- Mobile: same, CTA shrinks to icon or shorter text

### Navigation — App

- Background: Surface, sticky top
- Height: 56px
- Left: TibuAI wordmark
- Center: Page links (Fira Sans 14px/500, Text Primary, hover Text Secondary)
- Right: Mode toggle (Explore/Pro), theme toggle (sun/moon icon), avatar
- Mobile: hamburger menu with animated drawer, mode toggle stays visible

### Image Treatment

- **Hero photography**: Only as blurred/desaturated texture strip. `filter: blur(8px) saturate(0.15) brightness(0.7)`, `scale(1.1)` to prevent blur edges showing.
- **Product screenshots**: Not used on landing. In docs/blog, use with 8px radius and 1px border.
- **Athlete photos**: Not used. Data visualizations replace athlete imagery.
- **Maps**: 2D top-down view (MapLibre + CARTO Positron tiles). Route lines colored by sport/effort. No 3D terrain on landing.
- **SVG illustrations**: Monochrome, 1.5px stroke, consistent with Text Secondary color. Used in feature grid as mini data-charts, not icons.

### Pricing Columns

- Container: 1px Border Primary border, 8px radius, overflow hidden
- Columns separated by 1px vertical border (desktop) or horizontal border (mobile stacked)
- Highlighted tier: Surface background, Coral header label, breathing glow animation (`box-shadow` pulse, 4s cycle)
- Non-highlighted: Background color, Text Secondary header label
- Prices: JetBrains Mono 48px/600
- Currency: "MXN" specified in label
- Features list: Fira Sans 14px/300 with SVG checkmark (included) or SVG dash (not included)
- CTA: Primary coral pill on highlighted tier, secondary outlined on others

## 5. Layout & Spacing

### Base Unit

4px grid. Every spacing value is a multiple of 4. No exceptions.

### Spacing Scale

| Token | Value | Use |
|-------|-------|-----|
| space-1 | 4px | Tight gaps (icon to label, flag dot to metric name) |
| space-2 | 8px | Compact spacing (between sparkline and value, inline gaps) |
| space-3 | 12px | Default gap (between list items, card internal elements) |
| space-4 | 16px | Card padding (mobile), input padding, nav item gaps |
| space-5 | 20px | Product card gaps |
| space-6 | 24px | Card padding (desktop), grid gaps, section internal padding |
| space-8 | 32px | Section internal gaps, heading to content distance |
| space-10 | 40px | Section padding (mobile) |
| space-12 | 48px | Section padding (tablet) |
| space-16 | 64px | Section padding (desktop) |
| space-20 | 80px | Large section spacing (landing page sections) |

### Container

- Max content width: 1152px (72rem)
- Horizontal padding: 16px (mobile), 24px (tablet), 32px (desktop)
- Centered with auto margins

### Grid System

- 12-column implicit grid on desktop
- Feature grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` with 1px gap (divider style)
- Pricing: `grid-cols-1 md:grid-cols-3` with 0 gap, borders as dividers
- Dashboard athlete grid: full-width table on desktop, stacked rows on mobile
- Activity page: `grid-cols-1 lg:grid-cols-2` for map+chart side by side

### Whitespace Philosophy

TibuAI's whitespace strategy is deliberately generous — the opposite of a typical analytics dashboard. Most training platforms cram data into every pixel, creating cognitive overload. TibuAI uses generous section padding (64-80px desktop) and restrained content widths to create breathing room. If a section feels empty, it's probably right. The data within each section is allowed to be dense (Pro mode tables, chart overlays), but the space BETWEEN sections is sacred. This creates a rhythm: breathe → dive → breathe → dive.

### Border Radius Scale

| Value | Context |
|-------|---------|
| 0px | Photography, hero images, full-bleed elements |
| 4px | Small interactive elements (flag dots, mini badges) |
| 8px | Cards, containers, inputs, map containers, pricing columns |
| 9999px | Buttons, pills, toggles, tags (full pill) |
| 50% | Circular elements (avatar placeholders, icon buttons) |

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| Flat | No shadow, no border | Default state for page sections |
| Bordered | 1px solid Border Primary | Cards, containers, pricing columns, inputs |
| Hover | `0 4px 24px rgba(0,0,0,0.06)` | Feature grid cells on hover, interactive cards |
| Elevated | `0 8px 32px rgba(0,0,0,0.08)` | Modals, dropdown menus, mobile drawer |
| Focus | `outline: 2px solid #D45B45, offset: 3px` | Keyboard focus ring on all interactive elements |

### Dark Mode Shadows

| Level | Treatment |
|-------|-----------|
| Hover | `0 4px 24px rgba(0,0,0,0.3)` |
| Elevated | `0 8px 32px rgba(0,0,0,0.4)` |

### Elevation Philosophy

TibuAI's elevation model is nearly flat. Depth is communicated through borders and background shifts, not shadows. This reinforces the editorial, magazine-like quality — content lives on the page, not floating above it. The only shadows appear on hover (subtle, encourages interaction) and in elevated contexts (modals, drawers). No glassmorphism, no blur on cards, no frosted glass effects.

## 7. Animation & Motion

### Principles

1. **Every animation communicates** — none decorates. If removing the animation loses no information, remove it.
2. **`prefers-reduced-motion: reduce`** — all animations disabled. Content must be fully visible and functional without motion.
3. **GPU-composited only** — animate transform, opacity, clip-path, filter. NEVER animate width, height, top, left, margin, padding.
4. **`will-change` sparingly** — only on elements that animate frequently (feature cells, pricing columns)

### Easing Vocabulary

| Name | Value | Character | Use |
|------|-------|-----------|-----|
| Reveal | `expo.out` | Fast start, elegant deceleration | Heading reveals, content entry, clip-path wipes |
| Physical | `back.out(1.2)` | Slight overshoot = tangible weight | Layer expansions, mode toggles, interactive elements |
| Landing | `elastic.out(1, 0.3)` | Bouncy, satisfying snap | Number counters landing, scale animations completing |
| Smooth | `power2.out` | Gentle deceleration | Subtle fades, opacity changes |
| Linear | `none` | Constant speed | Scroll-linked animations (scrub), progress bars |
| Default | `200ms ease` | Quick, unobtrusive | Hover states, color transitions, border changes |

### Scroll Animation (GSAP ScrollTrigger)

- **Scrub**: `0.5` for most scroll-linked animations (slight lag = smooth), `1` for slow reveals
- **Snap**: Use on pinned sections: `snap: { duration: 0.3, ease: 'power1.inOut' }`
- **Start/End**: `'top 80%'` / `'top 20%'` for most reveals (complete within viewport, not at edges)
- **Cleanup**: All ScrollTrigger instances wrapped in `gsap.context()` with `.revert()` on unmount

### Scroll (Lenis)

- Library: Lenis (2KB gzipped)
- Duration: 1.2s
- Easing: `(t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))`
- Synced with GSAP ticker (not requestAnimationFrame separately)
- `lagSmoothing(0)` for perfect sync

### Technique Library

| Technique | Tool | Use |
|-----------|------|-----|
| SplitText char/word reveal | GSAP SplitText (free since 3.13) | All section headings — chars slide up with `rotateX` perspective or `clipPath: inset` |
| Clip-path geometric reveal | GSAP | Content blocks enter with `clipPath: 'inset(100% 0 0 0)'` → `'inset(0%)'` |
| Stagger from center | GSAP `stagger: { from: 'center' }` | Feature grid cells, data strip numbers — center reveals first, edges last |
| Number counter | GSAP tween with `onUpdate` | Stats section — counts 0→16, 0→3 with `toLocaleString('es-MX')` formatting |
| SVG strokeDashoffset | GSAP + ScrollTrigger scrub | Power curve drawing on scroll — path draws as user scrolls |
| Magnetic hover | Custom JS + GSAP | CTA buttons — attract toward cursor (20% distance), snap back with `elastic.out` |
| Parallax depth | GSAP ScrollTrigger | Hero headline moves at 0.7x scroll speed, flow field at 1x |
| Canvas flow field | Raw Canvas 2D + requestAnimationFrame | Hero background — 2500 particles following noise field, warm gray, cursor repulsion |
| Progress bar | CSS custom property + ScrollTrigger | 2px coral bar at page top, fills with scroll |
| Section divider draw | CSS animation triggered by IntersectionObserver | 1px horizontal lines draw left-to-right on scroll entry |

### What NOT to Animate

- No scroll velocity skew (diagonal movement on scroll — distracting)
- No Three.js/WebGL (too heavy for a landing page)
- No Lottie files (200KB+ JSON blocks LCP)
- No video backgrounds
- No bounce easing on UI elements (feels cheap)
- No continuous spinning/rotating elements (except map auto-rotate, which stops on interaction)
- No parallax on mobile (performance concern)

## 8. Responsive Behavior

### Breakpoints

| Name | Width | Key Changes |
|------|-------|-------------|
| Mobile | <640px | Single column, tighter padding (16px), stacked cards, hamburger nav, display text scales to 48px |
| Tablet | 640-1023px | 2-column grids, medium padding (24px), nav may still be collapsed |
| Desktop | 1024-1439px | Full layout, expanded nav, 3-column feature grid, 32px padding |
| Large Desktop | ≥1440px | Max-width container centered, increased margins |

### Touch Targets

- Minimum touch target: 44x44px (WCAG AA)
- Mobile nav icons: 48x48px touch area
- Metric buttons in Explore: minimum 36px height with 8px padding
- Insight expand/collapse: full row is tappable (not just the arrow)
- Toggle buttons: 44px minimum height

### Collapsing Strategy

- **Navigation**: Full links → hamburger menu below 1024px; mode toggle and theme toggle remain visible
- **Feature grid**: 3-col → 2-col at 768px → 1-col at 640px
- **Pricing columns**: 3-col → stacked at 768px; right borders become bottom borders
- **Explore/Pro split**: 2-col → stacked at 1024px
- **Hero headline**: 72px → 48px → 36px as viewport narrows
- **Section padding**: 80px → 48px → 40px as viewport narrows
- **Data strip**: hide swim/bike/run letters below 768px, keep core metrics
- **Charts**: full-width at all sizes, height reduces on mobile (from 300px to 200px)

### Image Behavior

- Hero photo strip: 4 images in horizontal flex, each `flex-1`, `object-cover`
- All hero images: `loading="eager"` (above the fold)
- Map: full-width, 220px height, `loading="lazy"` (below the fold)
- All Unsplash images: use `?w=800&q=60&auto=format` for optimized delivery

## 9. Do's and Don'ts

### Do

- Use monochrome as the default. The athlete's data provides color.
- Use Barlow Condensed uppercase for ALL headings — it's the brand voice. Never use it for body text.
- Use Fira Sans Light (300) for body text — the lightness is the signature.
- Use JetBrains Mono for ANY number, metric, formula, or data display.
- Explain every metric in plain Spanish (Mexican, tuteo). Layer 1 first.
- Use sport colors (swim/bike/run) ONLY in data visualizations, never in UI chrome.
- Keep generous whitespace between sections. Dense data within sections is fine.
- Reserve coral `#D45B45` strictly for CTAs, links, "AI" logo, and flags.
- Use `font-variant-numeric: tabular-nums` on ALL number displays.
- Animate with purpose — every motion should communicate state or guide attention.
- Use inline SVGs with consistent 1.5px stroke for illustrations (not icon libraries, not emoji).
- Always provide a Layer 1 explanation before showing raw data.
- Support `prefers-reduced-motion` — disable all animations.

### Don't

- Don't use gradients on backgrounds, buttons, or cards (especially blue-to-purple).
- Don't nest cards inside cards. Maximum one level of containment.
- Don't use emoji as icons (🚀 📊 ⚡ — these are AI slop signals).
- Don't use stock photography as primary visual. Only as heavily blurred texture.
- Don't use cyan as an accent color (the #1 AI slop indicator).
- Don't use generic copy ("Unlock the power of...", "Seamlessly integrate...").
- Don't add decorative animation that serves no communication purpose.
- Don't use shadcn/ui default styling. Use Radix primitives with custom styling.
- Don't use bold (700) for body text — reserve bold exclusively for Barlow Condensed headings.
- Don't use pure black `#000000` or pure white `#FFFFFF` for backgrounds.
- Don't show raw data without explanation. Don't show explanation without access to raw data.
- Don't use more than one accent color. Coral is it.
- Don't add hover lift/shadow effects to photography.
- Don't use 3D terrain on maps in the landing page — keep it 2D top-down.

## 10. AI Agent Instructions

### Quick Color Reference

- Primary CTA background: `#D45B45` (coral)
- Page background: `#FAFAF9` (light) / `#0C0E14` (dark)
- Card surface: `#FFFFFF` (light) / `#161820` (dark)
- Text: `#1C1917` (light) / `#E8E5E0` (dark)
- Secondary text: `#78716C` (light) / `#8B8580` (dark)
- Border: `#E7E5E4` (light) / `#2A2D35` (dark)
- Swim: `#0284C7` / Bike: `#16A34A` / Run: `#EA580C`

### Generating New Components

1. **Read this file first.** All decisions come from here.
2. **Light mode is default.** Dark mode adds `.dark` class on `<html>`.
3. **Coral `#D45B45` is ONLY for**: CTA buttons, text links, "AI" in logo, flag dots, active metric highlights, and chart power channel. Nothing else.
4. **Every metric needs 3 layers.** Layer 1 (Fira Sans, plain Spanish) → Layer 2 (expand inline, analogy) → Layer 3 (JetBrains Mono, formulas). Don't show raw data without explanation.
5. **Spanish (Mexican, tuteo) for all user-facing text.** Technical abbreviations (NP, TSS, IF, Pw:HR) stay in English but always have a Spanish Layer 1 explanation available.
6. **Before generating a card grid**, ask: "Is there a more intentional way to show this?" Usually there is — a table, a list, a chart. Cards are the laziest layout choice.
7. **Performance**: Dynamic import heavy components. `content-visibility: auto` below the fold. Cap `devicePixelRatio` at 2 for canvas. No barrel imports.
8. **Font discipline**: Barlow Condensed = headings ONLY. Fira Sans = body ONLY. JetBrains Mono = data ONLY. Never cross them.

### Example Component Prompts

- "Create an activity summary section with a coral-flagged metric (NP 237W), a Layer 1 explanation in Fira Sans 14px/300, an expandable Layer 2 with left border accent, and a collapsible Layer 3 with JetBrains Mono formula. Use inline expand animation with back.out(1.2) easing."
- "Build a team athlete grid for Pro mode: full-width table with Barlow Condensed 9px category headers, JetBrains Mono 10px metric values, inline sparkline SVGs (24px wide), and 6px flag dots (green/coral/red). Row separator 1px #E7E5E4. Hover highlight rgba(28,25,23, 0.04)."
- "Design a landing section heading with SplitText char reveal (GSAP, rotateX: -40, expo.out, 0.02s stagger) on a Barlow Condensed 48px uppercase heading, followed by Fira Sans 18px/300 description that fades in with blur(8px)→blur(0px) at 0.6s delay."
- "Create a route map component using MapLibre GL with CARTO Positron tiles, 2D top-down (pitch: 0), route line with gradient from bike green to coral, start/end markers, scroll-zoom disabled, 220px height, 8px border-radius."

### Iteration Guide

When refining existing TibuAI screens:
1. Check font usage — if JetBrains Mono is used for non-data text, fix it. If Barlow Condensed is used for body, fix it.
2. Check color — if coral appears anywhere other than CTAs/links/flags, remove it. If sport colors appear in UI chrome, move them to data context only.
3. Check spacing — everything should snap to the 4px grid. If padding is 15px, make it 16px.
4. Check animation — if an animation doesn't communicate (just decorates), remove it. If a heading doesn't have SplitText reveal, add it.
5. Check Layer 1 — if any metric shows a raw number without explanation, add the explanation.
6. Check mobile — if touch targets are below 44px, enlarge them. If content overflows horizontally, fix it.
