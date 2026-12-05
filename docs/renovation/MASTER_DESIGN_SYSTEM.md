# Master Design System — Path to CGL (v2.6.0)

## 1. Visual Direction
- **Identity**: Calm, disciplined, high-clarity **SSC CGL scholarly assessment platform** — zero visual clutter, zero generic neon gradients, crisp typographic hierarchy, and distraction-free exam surfaces.
- **Brand Preservation**: Full preservation of **Path to CGL** naming, Rank Badges (Bronze/Silver/Gold/Platinum/Inspector), Rank Promotion Celebration overlay, XP/Streak indicators, and TCS iON CBT exam aesthetics.

## 2. Semantic Color & Surface Tokens (`src/index.css`)
| Token | Light Mode | Dark Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `--surface-canvas` | `#f8fafc` | `#0b0f17` | Page background canvas |
| `--surface-elevated` | `#ffffff` | `#131924` | Primary cards, modals, sidebar |
| `--surface-subtle` | `#f1f5f9` | `#182130` | Nested KPI tiles, recessed wells |
| `--border-subtle` | `#e2e8f0` | `#1e293b` | Primary 1px crisp card dividers |
| `--border-strong` | `#cbd5e1` | `#334155` | Interactive controls & inputs |
| `--ink-primary` | `#0f172a` | `#f1f5f9` | Primary headings & body copy |
| `--ink-secondary` | `#475569` | `#94a3b8` | Secondary captions & metadata |
| `--accent-primary` | `#1d4ed8` | `#3b82f6` | Primary CTAs, active nav, focus rings |
| `--accent-success` | `#047857` | `#10b981` | Verified badges, Tier-II Mains, accuracy |
| `--accent-warning` | `#b45309` | `#f59e0b` | Needs review, pending queues, offline banners |
| `--accent-danger` | `#be123c` | `#f43f5e` | Destructive actions, negative marking, errors |

## 3. Typography & Numeric Discipline
- **Display**: `Plus Jakarta Sans` (`--font-display`) for headings, section titles, and rank labels.
- **Body**: `DM Sans` (`--font-sans`) for readable bilingual EN/HI stems, explanations, and forms.
- **Monospace / Telemetry**: `JetBrains Mono` (`--font-mono`) with `font-variant-numeric: tabular-nums` enforced on timers, scores, XP counters, ranks, room codes, and accuracy readouts.

## 4. Shared Primitives (`src/components/ui/DesignPrimitives.tsx`)
- `SurfaceCard`: Single-elevation container (`default`, `subtle`, `accent` tones).
- `SectionHeader`: Eyebrow + Display Title + Description + right-aligned action slot.
- `MetricTile`: Compact KPI cell with tabular numerals and semantic tones.
- `StatusBadge`: Crisp bordered status tag (`neutral`, `info`, `success`, `warning`, `danger`).
- `EmptyState`: Dashed low-noise empty container with clear guidance and optional CTA.

## 5. Responsive & Accessibility Rules
- **Breakpoints**: Desktop (`>=1024px` grouped 240px Admin sidebar / multi-column Student layout) and Mobile (`390px` horizontal scrollable `TopNav` strip, single-column stacking, `overflow-x: clip`).
- **Keyboard Focus**: High-contrast 2px `--accent-primary` `:focus-visible` outline on all interactive elements.
- **Print Styles**: `@media print` isolates `#getcgl-print-root` for clean A4 scorecards.
