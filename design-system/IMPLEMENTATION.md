# Implementation notes

How [`DESIGN.md`](DESIGN.md) (the style reference) is applied to the Kailas Giri Driving School site.
`DESIGN.md` is the source of truth. This file records the mapping and the few deliberate adaptations.

## Tokens

All colour, type-scale and radius tokens from the reference live in the `@theme` block of
`src/css/input.css`, so Tailwind generates matching utilities (`text-ink`, `text-steel`, `bg-faint-ash`,
`text-display-xl`, `rounded-card`, …). Spacing and layout tokens (`--spacing-24` … `--spacing-192`,
`--page-max-width`, `--section-gap`, `--card-padding`, `--element-gap`) are plain custom properties on `:root`.
That stops them overriding Tailwind's numeric spacing scale, where `p-24` must still mean 96px.

| Reference | Implementation |
|-----------|----------------|
| 56px container padding | `--gutter: clamp(20px, 3.9vw, 56px)`: exactly 56px on desktop, 20px on phones |
| Page max-width 1200px | `.page` = 1200px content + gutters |
| 58px section gap / 23px element gap | `mt-[58px]` between blocks, `gap-[23px]` in grids; sections are 96–144px apart (≥ 58px) |
| Display sizes 43 / 55 / 120 / 211px | Fluid `clamp()` values that reach the exact token size on desktop |
| Tracking in px (-12.03px at 211px …) | The same ratios expressed in em (-0.057em, -0.02em, -0.01em) so they hold at every size |

## Component map

| Reference component | Where |
|---------------------|-------|
| Top navigation bar | `<header>`: wordmark · local time and open status · comma-separated links · 8px ambient dot (filled = open, hollow = closed) |
| Hero display wordmark | `#top` h1: `KAILAS / GIRI` on two lines at 211px (weight 700, -0.057em), capped at 24vw so it fits phones |
| Floating showcase card | Yellow "40 years on NDA Road" card, absolutely positioned top-right of the hero on wide screens |
| Tagline section + scroll indicator | 19px statement (max 480px), underline link, `(Scroll)` |
| Project showcase card (full-bleed) | Three.js night-drive card and the blue-to-purple ratings card: 9.6px radius, centred white display type, white pill |
| Service block + service list display | `#courses`: Ink square media block with course details, and a stacked 55px list (selected = Ink, others = Steel) built as accessible vertical tabs |
| Pill tag / button | `.pill`, `.pill-outline`, `.pill-tag`, `.pill-toggle`, `.pill-option` |
| Underline text link | `.u-link` (the system's CTA; underline disappears on hover) |
| Faint Ash cards | The six Approach cards |
| Ink block surface | Course media block and the branch cursor-preview card |

## Deliberate adaptations

1. **Font:** Suisse Int'l is a commercial typeface. The font stack lists it first, so it is used when
   installed or self-hosted, and falls back to Inter (the reference's recommended substitute). The reference's
   `"kern" 0` is not applied, because Inter's spacing relies on kerning.
2. **Steel contrast:** Steel `#888a8b` is 3.5:1 on white. That passes WCAG AA for large text but not for 17px
   body text, so Steel is used only at large sizes: the service list, step numbers, the "Real experts." headline
   and ghosted instructor names on hover. Small secondary text stays Ink, and hierarchy comes from size and weight.
3. **Focus:** keyboard focus shows a 2px outline (white inside dark showcase cards). An outline is not a
   border, so the "≤ 1px borders" rule still holds for every border.
4. **Form errors:** no chromatic red. Invalid fields switch their 1px rule to dashed, and an `Error: …` message
   appears under the field, linked with `aria-describedby` and `aria-invalid`.
5. **Motion:** the reference describes a static art book. Motion stays quiet: type reveals, a pinned
   horizontal process track, cursor-follow preview and subtle springs, all disabled under
   `prefers-reduced-motion`.
6. **WhatsApp button:** the reference has no icons, but a WhatsApp glyph (Simple Icons, CC0) was requested
   for the chat button. To stay inside the system it is a monochrome Ink pill (white icon disc + number),
   not WhatsApp green. A 1px light edge keeps it legible over dark showcase cards, and keyboard focus
   inverts it to Paper.
7. **Previous styles removed:** the earlier amber "night road" theme and neumorphic soft UI were replaced.
   Neumorphism depends on drop shadows, which the reference forbids.

## Showcase content (the only place colour appears)

- Hero feature card: `#FFD93B` yellow, black type.
- Night-drive card: Three.js scene (amber car, warm streetlights) behind white display type.
- Ratings card: `linear-gradient(135deg, #2B5CFF, #6A3BFF, #B23CFF)` with white type (≥ 4.6:1) and animated sparkles.
