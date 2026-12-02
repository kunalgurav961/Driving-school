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
| `--color-asphalt-950` | `#05070C` | Hero (3D scene), header glass, preloader |
| `--color-asphalt-900` | `#0A0E17` | Sticky mobile CTA, journey road markers |
| `--color-neu` | `#EFE9DE` | Light neumorphic surface (see below) |
| `--color-neu-dark` | `#151A25` | Dark neumorphic surface (see below) |
| `--color-primary-deep` | `#92400E` | Amber **text** on light backgrounds (5.9:1 on the soft stone base) |
| `--color-ink` | `#0F172A` | Headings & body on light (replaces Master's `#78350F` for neutrality) |

- Amber `#F59E0B` is **never** used as text on light backgrounds (2:1 contrast) — fills only.
- Amber text on dark uses `#FBBF24` (11:1 on asphalt).
- **Focus ring** uses Accent blue `#2563EB` (3px outline, 3px offset) because it clears 3:1 on both soft surfaces
  (Master's black ring is invisible on dark sections).

## Neumorphism (Soft UI) Layer

Style source: UI/UX Pro Max `neumorphism`: *embossed / debossed, monochromatic, one light source,
smooth 150ms press*. Accessibility risk is **high**, so the mitigations below are mandatory.

| Surface | Base | Shadow (bottom-right) | Highlight (top-left) | Used in |
|---------|------|-----------------------|----------------------|---------|
| `.neu-light` | `#EFE9DE` warm stone | `#C9BFAC` | `#FFFFFF` | Why, Courses, Instructors, Pricing, FAQ |
| `.neu-dark` | `#151A25` | `#0A0D13` | `#212939` | Kinetic band, Journey, Reviews, Booking, Footer |

Components (all read the section's CSS variables, so they work on both surfaces):

| Class | Meaning |
|-------|---------|
| `.neu-raised` / `-sm` / `-lg` | Extruded surface: cards, tiles, FAQ items |
| `.neu-inset` / `-sm` | Pressed-in surface: inputs, badges, progress tracks, toggle track |
| `.neu-btn` + `.neu-convex` | Pressable knob: raised → deeper on hover → inset on `:active` |
| `.neu-shadow` / `-sm` | Shadow only, for coloured surfaces (amber tiles and badges) |
| `.neu-groove-top` | Engraved divider |

**State language:** *raised = available, pressed-in = selected/active*. Every pressed state also changes
text colour to the accent (amber-800 on light, amber-400 on dark), and selected filters/options show an
**amber LED dot**, so state never relies on shadow alone.

**Mandatory mitigations**
- Text ≥ 4.5:1 on both bases (checked: ink 14.8, slate-600 6.3, amber-800 5.9 on light; slate-400 6.8, amber-400 10.4 on dark).
- 1px highlight edge (`--neu-edge`) on raised elements so boundaries stay visible.
- Primary CTAs stay **solid amber** (high contrast); soft styling is only for secondary controls.
- Blue focus ring (3px, 3.4–4.3:1) is unchanged on every control.
- Never combine `.neu-*` with Tailwind `ring-*` / `shadow-*` utilities on the same element (they override `box-shadow`).
- Not used over the Three.js hero, header, ticker or sticky CTA (soft shadows need a flat, matching background).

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
- Cards: `rounded-3xl` (24px), neumorphic raised surface, lift on hover via inner wrapper (no layout shift).

## Motion

| Library | Responsibility |
|---------|----------------|
| **Three.js** | Hero night-road scene (procedural car, streetlights, skyline). Pauses off-screen, DPR capped at 2, static frame under reduced motion. |
| **GSAP** (ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG) | Preloader, hero intro, split headings, kinetic type scrub, course filter (Flip), pinned journey road with car following the path, counters. |
| **Motion** (formerly Framer Motion) | In-view reveals, scroll progress bar, spring hover / press / magnetic / tilt micro-interactions, pricing number tweens, FAQ accordion, menu, form success state. |

- Every animation is skipped and the final state rendered when `prefers-reduced-motion: reduce` is set.
- Hidden-before-reveal states are gated behind the `.motion-ready` class that JS adds, so content is visible without JS.
