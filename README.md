# Apex Driving Academy — Driving School Website

A modern, animated single-page website for a driving school, built with **HTML**, **Tailwind CSS v4**,
**JavaScript**, **GSAP**, **Motion** (the vanilla-JS successor of Framer Motion) and **Three.js**.
The visual direction was generated with the **UI/UX Pro Max** design package.

## Highlights

- **3D hero (Three.js):** a procedurally modelled driving-school car (lit roof sign and L-plate) cruising a night road
  past streetlights, guard rails, trees and a city skyline. Camera swoop intro, mouse parallax, scroll pull-back.
  No external 3D models or textures. Everything is generated in code.
- **GSAP:** traffic-light preloader, hero headline reveal, SplitText headings, scroll-scrubbed kinetic type,
  Flip-animated course filter, a **pinned "road to your licence" journey** where a car drives along an SVG road
  (MotionPath + DrawSVG) and lights up each step, and animated stat counters.
- **Motion (Framer Motion):** in-view reveals, scroll progress bar, spring hover/press/magnetic buttons,
  3D tilt cards, pricing toggle with number tweening, FAQ accordion, mobile menu and form success animation.
- **Neumorphism (soft UI):** content sections use a warm-stone light surface and a deep-navy dark surface. Cards,
  tiles and controls are embossed, and selected states are pressed in with an amber LED indicator (filters,
  pricing toggle, FAQ knobs, form fields and options). See `design-system/apex-driving-academy/pages/home.md`.
- **Sections:** Hero · Why us (bento grid) · Courses · How it works · Stats · Instructors · Pricing · Reviews ·
  FAQ · Booking form · Footer, plus a sticky mobile "Book now" bar.
- **Accessible & responsive:** semantic landmarks, skip link, visible focus rings, labelled form with inline
  validation, keyboard-friendly menu (focus trap and Esc), `prefers-reduced-motion` support (static 3D frame,
  no motion) and content visible without JavaScript. Tested at 360–1440px with no horizontal scroll.
- **Performance:** 3D rendering pauses when off-screen or the tab is hidden, pixel ratio is capped, props are
  instanced and all JS is bundled and minified.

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
src/js/scene.js                # Three.js hero scene
assets/css/styles.css          # built CSS (generated)
assets/js/main.js, scene.js    # built JS bundles (generated)
assets/img/favicon.svg
design-system/apex-driving-academy/
  MASTER.md                    # UI/UX Pro Max design system (colors, type, spacing, rules)
  pages/home.md                # home-page overrides ("night road" art direction, motion map)
```

## Customising

All business details are **placeholders**. Replace them before going live:

| What | Where |
|------|-------|
| Brand name, logo | `index.html` (`Apex`, `#logo-mark` SVG symbol), `assets/img/favicon.svg` |
| Phone, email, address, hours | `index.html` (header, FAQ, booking section, footer, JSON-LD in `<head>`) |
| Courses, prices, packages | `index.html` (`#courses`, `#pricing`; automatic prices in `data-automatic`) |
| Instructors, reviews, stats | `index.html` (`#instructors`, `#reviews`, `data-count` stats) |
| Booking form submission | `src/js/main.js` → `initForm()`: replace the simulated delay with a `fetch` to your backend or form service |
| Colors & fonts | `src/css/input.css` `@theme` block (mirrors `design-system/.../MASTER.md`) |
| Neumorphic surfaces & shadows | `src/css/input.css` → `.neu-light` / `.neu-dark` variables and `.neu-*` classes |

After editing anything in `src/`, run `npm run build`. Tailwind only generates classes it finds in
`index.html` and `src/js`.

## Tech

| Library | Version |
|---------|---------|
| Tailwind CSS (CLI) | 4.3.5 |
| GSAP (ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG) | 3.15.1 |
| Motion (formerly Framer Motion) | 14.14.0 |
| Three.js | 0.187.0 |
| esbuild-wasm (WebAssembly build of esbuild) | 0.28.2 |

Fonts: Outfit (headings) and Work Sans (body) from Google Fonts.
