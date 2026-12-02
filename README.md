# Apex Driving Academy — Driving School Website

A single-page website for a driving school, built with **HTML**, **Tailwind CSS v4**, **JavaScript**,
**GSAP**, **Motion** (the vanilla-JS successor of Framer Motion) and **Three.js**.

The design follows the editorial style reference in [`design-system/DESIGN.md`](design-system/DESIGN.md):
*oversized type on a white gallery floor, where the wordmark is the room.* Implementation notes and the
few deliberate adaptations are in [`design-system/IMPLEMENTATION.md`](design-system/IMPLEMENTATION.md).

## Highlights

- **Editorial monochrome system:** pure white Paper, pure black Ink and a single Steel grey. One neo-grotesque
  typeface at monumental sizes (211px wordmark, -0.057em tracking), hairline 1px rules, zero shadows,
  pill-shaped controls and underlined text links instead of filled buttons.
- **Colour only in showcase content:** a yellow featured card in the hero, a Three.js night-drive card and a
  blue-to-purple ratings card. The UI chrome itself has no hue.
- **Three.js showcase:** a procedurally modelled driving-school car (lit roof sign and L-plate) cruising a night
  road past streetlights, guard rails and a city skyline. The camera swoops in when the card comes into view and
  reacts to the mouse and to scrolling. No external 3D models or textures.
- **GSAP:** the hero wordmark rises letter by letter (SplitText), headings reveal line by line, kinetic display
  type scrubs with scroll, the five-step process is a **pinned horizontal track** with a progress hairline and
  dot, and stats count up.
- **Motion (Framer Motion):** in-view reveals, scroll progress hairline, course list as accessible vertical tabs
  (Ink vs Steel tonal hierarchy), an Ink preview card that follows the cursor over the instructor index, pricing
  number tweens, a review slider, FAQ accordion, mobile menu and spring press/magnetic pills.
- **Live details:** the nav shows the local time and an "Open now / Closed now" status, mirrored by the 8px dot.
- **Accessible & responsive:** semantic landmarks, skip link, visible focus outlines, keyboard tabs and menu
  (focus trap and Esc), labelled form with inline validation, `prefers-reduced-motion` support (static 3D frame,
  no motion) and content visible without JavaScript. Tested at 360–1440px with no horizontal scroll.
- **Performance:** 3D rendering pauses when the card is off-screen or the tab is hidden, pixel ratio is capped,
  props are instanced and all JS is bundled and minified.

## Quick start

The built files are committed, so you can **open `index.html` directly in a browser**. No build step is needed.

To edit and rebuild:

```bash
npm install
npm run dev      # builds, watches CSS + JS, serves at http://localhost:5173
npm run build    # production build → assets/css/styles.css, assets/js/main.js, assets/js/scene.js
```

### Building on Android / mobile editors

JavaScript is bundled with **`esbuild-wasm`**, the WebAssembly build of esbuild, so the build runs anywhere
Node.js runs. That includes Android, Termux and mobile VS Code apps that can't execute native binaries. It
produces byte-identical output to native esbuild. Run the build commands in a terminal: the esbuild-wasm CLI
crashes if its output is redirected to a file (`npm run build > log.txt`), but piping (`| tee log.txt`) is fine.

## Project structure

```
index.html                     # page markup (Tailwind utility classes)
src/css/input.css              # Tailwind v4 entry: design tokens (@theme), base + component styles
src/js/main.js                 # GSAP + Motion interactions
src/js/scene.js                # Three.js night-drive showcase
assets/css/styles.css          # built CSS (generated)
assets/js/main.js, scene.js    # built JS bundles (generated)
assets/img/favicon.svg
design-system/
  DESIGN.md                    # the style reference (source of truth for tokens and rules)
  IMPLEMENTATION.md            # how the reference is applied, component map, adaptations
```

## Customising

All business details are **placeholders**. Replace them before going live:

| What | Where |
|------|-------|
| Brand name | `index.html` (`APEX` wordmark, nav, footer), `assets/img/favicon.svg` |
| Phone, email, address, hours | `index.html` (menu, contact section, footer, JSON-LD in `<head>`) |
| WhatsApp number (+91 90289 08958) | `index.html` → the floating `.whatsapp-fab` link and the WhatsApp row in `#contact` (`https://wa.me/919028908958`, country code + number, no `+` or spaces) |
| Time zone & opening hours for the live clock | `src/js/main.js` → `SCHOOL_TIME_ZONE`, `OPENING_HOURS` |
| Courses | `index.html` → the `role="tab"` buttons in `#courses` (each carries its details as `data-*` attributes) |
| Packages & prices | `index.html` → `#pricing` (automatic prices in `data-automatic`) |
| Instructors, reviews, stats | `index.html` → `#instructors`, `#quotes`, `data-count` stats |
| Booking form submission | `src/js/main.js` → `initForm()`: replace the simulated delay with a `fetch` to your backend or form service |
| Colours, type scale, radii | `src/css/input.css` `@theme` block (mirrors `design-system/DESIGN.md`) |

After editing anything in `src/`, run `npm run build`. Tailwind only generates classes it finds in
`index.html` and `src/js`.

## Tech

| Library | Version |
|---------|---------|
| Tailwind CSS (CLI) | 4.3.5 |
| GSAP (ScrollTrigger, SplitText) | 3.15.1 |
| Motion (formerly Framer Motion) | 14.14.0 |
| Three.js | 0.187.0 |
| esbuild-wasm (WebAssembly build of esbuild) | 0.28.2 |

Font: the reference typeface is Suisse Int'l (commercial). The site uses it automatically if it is installed or
self-hosted, and otherwise falls back to **Inter** from Google Fonts, the substitute the reference recommends.
