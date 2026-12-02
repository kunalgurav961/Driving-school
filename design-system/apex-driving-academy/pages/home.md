# Home Page Overrides

> **PROJECT:** Apex Driving Academy
> **Page Type:** Landing / Marketing (single page)

> ⚠️ **IMPORTANT:** Rules in this file **override** the Master file (`../MASTER.md`).
> Only deviations from the Master are documented here. For all other rules, refer to the Master.

---

## Art Direction — "Night Road"

The Master palette (energetic amber + booking blue, Outfit / Work Sans) is kept, but the home page
alternates **dark "asphalt" sections** with the Master's warm cream sections to create rhythm and
let amber read like road-sign paint / headlights.

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-asphalt-950` | `#05070C` | Hero, reviews, footer background |
| `--color-asphalt-900` | `#0A0E17` | Journey section, featured pricing card |
| `--color-asphalt-800` | `#111726` | Cards on dark |
| `--color-asphalt-700` | `#1B2335` | Borders / dividers on dark |
| `--color-primary-deep` | `#B45309` | Amber **text** on light backgrounds (4.9:1 on cream) |
| `--color-ink` | `#0F172A` | Headings & body on light (replaces Master's `#78350F` for neutrality) |

- Amber `#F59E0B` is **never** used as text on light backgrounds (2:1 contrast) — fills only.
- Amber text on dark uses `#FBBF24` (11:1 on asphalt).
- **Focus ring** uses Accent blue `#2563EB` (3px outline, 3px offset) because it clears 3:1 on both cream and asphalt
  (Master's black ring is invisible on dark sections).

## Layout Overrides

- **Max Width:** 84rem (1344px) content wrapper, 20–32px side gutters
- **Layout:** Full-bleed sections, bento grid for features, 3-up card grids, pinned journey stage on ≥1024px
- Section order: Hero (3D) → Ticker → Why (bento) → Courses (filterable) → Kinetic type → Journey (pinned) + Stats →
  Instructors → Pricing → Reviews (marquee) → FAQ → Booking form → Footer
- CTA placement: header (sticky) + hero + pricing + booking section + mobile sticky bottom bar

## Effects Overrides

- Master says "no gradients/shadows" for this page type — **overridden**: soft amber glows, glass HUD cards,
  grain overlay on dark sections and layered shadows on cards are allowed to create depth.
- Buttons are pill-shaped (`border-radius: 9999px`), min-height 48px.
- Cards: `rounded-3xl` (24px), 1px border, lift on hover via inner wrapper (no layout shift).

## Motion

| Library | Responsibility |
|---------|----------------|
| **Three.js** | Hero night-road scene (procedural car, streetlights, skyline). Pauses off-screen, DPR capped at 2, static frame under reduced motion. |
| **GSAP** (ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG) | Preloader, hero intro, split headings, kinetic type scrub, course filter (Flip), pinned journey road with car following the path, counters. |
| **Motion** (formerly Framer Motion) | In-view reveals, scroll progress bar, spring hover / press / magnetic / tilt micro-interactions, pricing number tweens, FAQ accordion, menu, form success state. |

- Every animation is skipped and the final state rendered when `prefers-reduced-motion: reduce` is set.
- Hidden-before-reveal states are gated behind the `.motion-ready` class that JS adds, so content is visible without JS.
