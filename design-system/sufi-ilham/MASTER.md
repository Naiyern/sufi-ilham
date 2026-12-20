# Sufi Ilham — Editorial Design System

This is the visual source of truth for the author website. It combines the project's established identity with the UI/UX Pro Max review: **Editorial Grid / Magazine** is the closest style match for a content-rich author archive. The generated generic palette was not adopted; keep the site's own warm paper, ink, and vermilion identity.

## Brand character

- **Purpose:** an author-led home for philosophy, romance, myth, suspense, and the complete book catalogue.
- **Voice:** thoughtful, literary, human, clear; confident without sounding like a SaaS product.
- **Visual idea:** a deep-space observatory for a literary archive — the whole site is one continuous night (void stock, starfield, nebula light, film grain) with strong serif display type, real author/book imagery, and vermilion/gold light reserved for rules, markers and glows. The cinematic layer is a sequence of full-bleed editorial scenes: a floating glass-pill masthead, a full-viewport aurora hero whose portrait dissolves into the void, focus-pull page cuts with flying book covers, scroll-linked parallax, and dark glass componentry throughout. The FUTURELIGHT and CINEMASCAPE passes (2026-12-20, owner-directed) built the chrome, grain and motion this rests on; the ASTRAL pass (2026-12-20) redefined the tokens so the entire archive — paper, ink, rules — is mixed inside the night rather than printed on it.
- **Primary journey:** meet the author → browse the archive → latest releases as a full-bleed interlude → series worlds, the author chapter, and the figures overture.
- **Cinematic treatment:** structure the home page as distinct scenes: an opening frame, a cover-art spotlight, a contact-sheet archive, accent-graded series worlds, a documentary author portrait, and a closing intertitle. Use the author's real photography and verified book art; reserve vermilion and antique gold for light, rules, and scene markers. Keep text planes high-contrast and covers legible.

## Tokens

Use the CSS custom properties in `src/styles/global.css`; do not scatter new color literals through components.

| Role | Light | Dark | Token |
|---|---|---|---|
| Paper / page (void) | `#08080f` | — | `--paper` |
| Raised surface | `#10101d` | — | `--paper-2` |
| Soft surface | `#1b1b2e` | — | `--paper-3` |
| Primary ink (starlight) | `#f2ecdd` | — | `--ink` |
| Supporting ink | `#cdc5b4` | — | `--ink-2` |
| Quiet text | `#9d97a9` | — | `--ink-3` |
| Editorial accent (vermilion) | `#ff6f52` | — | `--mark` |
| Antique gold | `#e2b557` | — | `--mark-2` |

Maintain at least 4.5:1 contrast for normal text and keep focus indicators distinct from borders and decorative rules.

## Typography

- **Display:** Instrument Serif for the author name, section titles, book titles, and pull quotes.
- **Reading:** Newsreader Variable for paragraphs and longer editorial copy.
- **Utility:** IBM Plex Mono for labels, metadata, dates, and controls.
- **Urdu:** Noto Nastaliq Urdu where Urdu content is shown.
- Fonts are self-hosted. Keep them local; do not add render-blocking remote font imports.

## Layout and content

- Use a clear editorial grid, fluid widths, and responsive reflow; avoid fixed-width page layouts.
- The homepage opens with the real author portrait, the author name, a concise proposition, a current-release route, and a direct path into the book index.
- Catalogue numbers and the latest release must remain data-derived from `src/data/site.ts` / `src/data/books.json`.
- Make archive discovery useful at catalogue scale: search titles, subtitles, series, genres, languages, availability, and summaries; filter by genre/availability and series; sort by newest, title, or page count; and provide a contextual result count plus a one-action reset/no-results recovery.
- Use supplied author photographs and actual book covers; never invent endorsements, reviews, or publication facts.
- Close each route with the ink colophon: an oversized author signature, data-derived catalogue counts, and clear correspondence, latest-title, series, and legal paths.
- Legal pages use the same paper-and-ink editorial voice: an open title band, a compact contents rail on wide screens, a stacked scrollable contents panel on small screens, readable line lengths, and tables contained in horizontal scrollers.

## Interaction and accessibility

- Interactive controls should be comfortably targetable (44px minimum in this project) with visible hover and keyboard-focus states. The wide-screen chapter rail tracks the scene at the viewport center; on touch and smaller screens it becomes a sticky, horizontally scrollable strip. Keep native anchors and ordinary page scrolling at every size—never hijack vertical scroll.
- Use native buttons and links, meaningful names for icon controls, accurate `aria-expanded` / `aria-pressed` states, and logical tab order.
- Keep keyboard focus inside an open dialog and return it to the invoking control when the dialog closes. A closed off-canvas menu must be inert.
- The page must remain readable when JavaScript is unavailable; scroll reveals are progressive enhancement only.
- Respect `prefers-reduced-motion`; animation is decorative, never required to understand content. Use slow, low-amplitude image drift, one-time frame reveals, and restrained pointer-led light only as progressive enhancement on fine pointers; do not scroll-jack, hide text, or make motion a navigation requirement.
- Sound is opt-in for new visitors. Do not autoplay audio.
- Test the main experience at 375px, 768px, 1024px, and 1440px; prevent horizontal page overflow.

## Avoid

- Generic startup gradients, neon pink accents, glass used as decoration rather than for functional chrome, or a wholesale framework/component-library rewrite. Light on the void must be mixed from the brand tokens (vermilion, gold, violet) at low opacity — atmosphere, not a rainbow mesh.
- Hover-only actions, tiny icon buttons, hidden catalogue search, inaccessible modal/menu states, or motion that conceals content.
- Autoplaying audio, remote font dependencies, stock author imagery, or claims that imply an email service when the form only opens WhatsApp.

## ZENITH pass (2026-12-20) — ten times the finish

- The ASTRAL night is unchanged; ZENITH spends effort on the last mile of every surface. Numbers that were static now count up (`data-count`, existing counter code) on the hero stats and Cosmos figures; filter chips carry live catalogue counts; book facts gain a reading-time estimate and series books a "Book N of M" progress bar.
- Catalogue controls and the Discover path-jump stick under the pill masthead as glass instrument bars (desktop/tablet only; static on phones). Series steps wear their covers and the reading-order rail fills with scroll (`animation-timeline: view()` with a static fallback).
- Atmosphere details at low amplitude: Cosmos shooting stars, breathing hero halo, seam-knob pulse, ghost path numerals, 404 orbit ring and flowing numeral gradient, button sheen sweeps, spec diamonds.
- Reader: chrome hides on scroll down / returns on scroll up (focus-within always reveals), a "~N min left" chip, `+`/`-` font keys and `f` chrome toggle, LTR drop cap.
- Colophon shows the author's live time (Asia/Kolkata). Every addition is additive markup/CSS/JS with reduced-motion, forced-colors, print and touch brakes; no-JS keeps the server-rendered final values.

## ORBIT pass (2026-12-20) — animated, smoother, futuristic

- **Aurora ribbons** (screen-blended, blur-free gradients) drift over the home and Discover heroes; the hero aurora also parallaxes against scroll.
- **Constellation threads** link each Cosmos star to its nearest neighbour (deterministic, seeded) and fade in with scroll (`animation-timeline: view()`, static fallback).
- **Accent meteors** streak book and series heroes in each series' own accent colour; sparse cycles with negative delays, invisible under reduced motion.
- **Orbital instrument ring** around the hero portrait: tick-mark conic ring + dashed inner ring + a glowing satellite that completes one revolution per 48s.
- **Comet progress**: the scroll rule gains a glowing head; the masthead pill carries a live `000%` readout; the colophon reports the visitor's detected Amazon store.
- **Velocity-aware parallax** in `live.ts`: layers surge with smoothed scroll velocity and settle (self-stopping loop); reveals gain a whisper of overshoot spring; 3D covers gain a holographic foil layer that sweeps with the pointer (`.b3d-sheen`).
- **HUD brackets** appear on release-card corners on hover; sticky catalogue/path bars gain a glass refraction edge. All decorative layers hide under forced-colors/print; reduced-motion keeps static, pretty surfaces.
