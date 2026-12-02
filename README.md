# Kailas Giri Driving School — Website

Website for **Kailas Giri Driving School** (Kailas Giri Motor Driving School), Shivane, Pune, established 1986.
It is a single page built with **HTML**, **Tailwind CSS v4**, **JavaScript**, **GSAP**, **Motion** (the
vanilla-JS successor of Framer Motion) and **Three.js**.

**Main office:** Office No. 40, Sai Shraddha Apartment, NDA Road, near More Petroleum, Shivane, Pune 411023.

The design follows the editorial style reference in [`design-system/DESIGN.md`](design-system/DESIGN.md):
*oversized type on a white gallery floor, where the wordmark is the room.* Implementation notes and the
few deliberate adaptations are in [`design-system/IMPLEMENTATION.md`](design-system/IMPLEMENTATION.md).

## Highlights

- **Editorial monochrome system:** pure white Paper, pure black Ink and a single Steel grey. One neo-grotesque
  typeface at monumental sizes (211px wordmark, -0.057em tracking), hairline 1px rules, zero shadows,
  pill-shaped controls and underlined text links instead of filled buttons.
- **Colour only in showcase content:** a yellow featured card in the hero, a Three.js night-drive card and a
  blue-to-purple ratings card. The UI chrome itself has no hue.
- **Real school content:** established 1986; car (LMV) and heavy-vehicle (HMV) training; ladies batches with a
  female trainer; five branches (Shivane, Warje Malwadi, Kondhwe-Dhawade, Pashan, Bavdhan); Justdial rating;
  address, phone numbers, map and directions; WhatsApp chat button.
- **Three.js showcase:** a procedurally modelled driving-school car (lit "KAILAS GIRI" roof sign and L-plate) cruising a night
  road past streetlights, guard rails and a city skyline. The camera swoops in when the card comes into view and
  reacts to the mouse and to scrolling. No external 3D models or textures.
- **GSAP:** the hero wordmark rises letter by letter (SplitText), headings reveal line by line, kinetic display
  type scrubs with scroll, the five-step process is a **pinned horizontal track** with a progress hairline and
  dot, and stats count up.
- **Motion (Framer Motion):** in-view reveals, scroll progress hairline, course list as accessible vertical tabs
  (Ink vs Steel tonal hierarchy), an Ink preview card that follows the cursor over the branch index, FAQ
  accordion, mobile menu, WhatsApp button and spring press/magnetic pills.
- **Live details:** the nav shows the current time in Pune (IST) and an "Open now / Closed now" status, mirrored
  by the 8px dot.
- **Admin dashboard (demo)** — [`admin-dashboard.html`](admin-dashboard.html). There is no visible link on
  the site: the **© symbol in the footer's copyright line is a secret button** that opens it (it looks like
  plain text). This only hides the entry point; anyone with the URL can still open the page, so a live version
  needs a login. Features: overview stats (students, fees collected and pending, students with fees remaining, fully paid,
  collection rate), add students, collect fees, recent payments, pending fees by course, search and filters, and a
  **"Send fee reminder"** button. Data is saved in the browser (localStorage) and starts with sample students.
  Reminders to sample students are simulated; for students you add, "Remind" opens WhatsApp with the message
  ready. A live version needs a backend, an admin login and an SMS/WhatsApp provider.
  - **Design:** unlike the monochrome website, the dashboard is an app-style UI with soft, purposeful colour.
    Indigo is used for actions, a blue-to-violet gradient for the headline "Fees collected" card, and emerald /
    amber / rose for paid / part-paid / unpaid. Status always comes with an icon and a label, never colour alone.
    The palette lives in the `--color-adm-*` tokens and the `.adm-*` components in `src/css/input.css`.
  - **Mobile first:** on phones there is a bottom tab bar (Overview, Students, a central **+** button to add a
    student, Payments, Remind), student cards with large Collect / Remind buttons, and forms that slide up as
    bottom sheets. Touch targets are at least 44px and inputs use 16px text so iOS doesn't zoom. Tablets get a
    two-column card grid, and a full table appears from 1280px.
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
npm run build    # production build → assets/css/styles.css, assets/js/main.js, scene.js, admin.js
```

### Building on Android / mobile editors

JavaScript is bundled with **`esbuild-wasm`**, the WebAssembly build of esbuild, so the build runs anywhere
Node.js runs. That includes Android, Termux and mobile VS Code apps that can't execute native binaries. It
produces byte-identical output to native esbuild. Run the build commands in a terminal: the esbuild-wasm CLI
crashes if its output is redirected to a file (`npm run build > log.txt`), but piping (`| tee log.txt`) is fine.

## Project structure

```
index.html                     # page markup (Tailwind utility classes)
admin-dashboard.html           # admin dashboard demo (students & fees)
src/css/input.css              # Tailwind v4 entry: design tokens (@theme), base + component styles
src/js/main.js                 # GSAP + Motion interactions
src/js/admin.js                # admin dashboard logic (localStorage demo data, reminders)
src/js/scene.js                # Three.js night-drive showcase
assets/css/styles.css          # built CSS (generated)
assets/js/main.js, scene.js    # built JS bundles (generated)
assets/img/favicon.svg
design-system/
  DESIGN.md                    # the style reference (source of truth for tokens and rules)
  IMPLEMENTATION.md            # how the reference is applied, component map, adaptations
```

## Customising

The business details come from the school's own website and public listings (Justdial, Facebook). Please
confirm them with the school, especially phone numbers and office hours, which differ between listings.

| What | Where |
|------|-------|
| School name | `index.html` (`KAILAS GIRI` wordmark, nav, footer, `<title>`, JSON-LD), `assets/img/favicon.svg`, 3D roof sign in `src/js/scene.js` |
| Address, phone numbers, hours | `index.html` (menu, FAQ, contact section, footer, JSON-LD in `<head>`) |
| WhatsApp number (+91 90289 08958) | `index.html` → the floating `.whatsapp-fab` link, the WhatsApp row in `#contact` and the footer (`https://wa.me/919028908958`, country code + number, no `+` or spaces) |
| Time zone & opening hours for the live clock | `src/js/main.js` → `SCHOOL_TIME_ZONE` (`Asia/Kolkata`), `OPENING_HOURS` (Mon–Sat 10:00–20:00) |
| Courses | `index.html` → the `role="tab"` buttons in `#courses` (each carries its details as `data-*` attributes) |
| Branches | `index.html` → `#branches` rows (and the "Preferred branch" options in the form) |
| Rating & review link | `index.html` → `#reviews` card and the "At a glance" stats (Justdial 4.3 / 74 reviews, check before publishing) |
| Map | `index.html` → the `.map` iframe and "Open in Google Maps" link in `#contact` |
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
