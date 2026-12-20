# Sufi Ilham — Official Author Website

An original, cinematic multi-page website for **Sufi Ilham** (pen name of MD Naiyer Alam).
The live catalogue in `src/data/books.json` contains **40 entries** — **36 published titles**
(35 with Amazon store links and one free Urdu novella to read online) plus **four forthcoming
titles**. (Counts are derived from `books.json` by the test suite; keep them in step when a
title is added.) The
catalogue spans non-fiction, literary fiction, romance, fantasy, thrillers, and Urdu- and
Hindi-language works. Catalogue data feeds the homepage, search, book pages, series pages and
structured data. Every line of design, copy, code and music here was made for this site — no
templates, no stock, no copied marketing text.

## What's in this folder

| Path | Description |
|---|---|
| `src/pages/` | Astro routes for the homepage, book details, series, contact, legal pages, reader, RSS and sitemap |
| `src/components/`, `src/layouts/` | Shared navigation, book cards/dialogs, command palette, footer and page shell |
| `src/scripts/`, `src/styles/` | Progressive-enhancement interactions and the shared visual system |
| `src/data/books.json` | Catalogue source data; published and upcoming books feed the homepage and detail pages |
| `public/` | Static covers, author photography, the optional soundtrack, reader PDF, icons and crawler files |
| `design-system/sufi-ilham/` | Master design guide and homepage, book-detail and series page overrides |
| `.agents/skills/ui-ux-pro-max/` | Project-local UI/UX Pro Max skill, reference notes and search data |
| `scripts/verify-build.mjs` | Checks routes, redirect stubs, internal links/fragments, unique IDs, one h1 per page and image alt attributes |
| Root `index.html`, route folders and `_astro/` | Generated GitHub Pages output; edit `src/`, then regenerate with `npm run deploy` |

## How to build and publish

This is a static Astro site. Use **Node.js 22.22 or newer** (see `.nvmrc`) to develop and
generate the files (required by the current dependency versions); GitHub Pages serves the
generated output without an application server or database.

```bash
npm ci
npm run dev -- --host 0.0.0.0   # local preview at http://localhost:4321/sufi-ilham/
npm run check                   # typecheck (astro check)
npm run build                   # generate dist/ and verify it
npm test                        # build, verify, then run the test suites
npm run deploy                  # test, sync and verify GitHub Pages output in the repo root
```

Every push and pull request runs the same check/build/test/audit pipeline in GitHub Actions
(`.github/workflows/ci.yml`), and Dependabot opens weekly dependency-update PRs, so a change
does not reach `main` unbuilt or unaudited.

This repository's GitHub Pages site is <https://naiyern.github.io/sufi-ilham/>. Pages serves the
**repository root** of `main` (`build_type: legacy`), so `npm run deploy` copies Astro's `dist/`
output to the root. The sync step (`scripts/deploy-sync.mjs`) first removes the generated
directories (`_astro/`, route folders, `images/`, `vendor/`), so files the build no longer
produces — renamed pages, old hashed bundles, removed images — do not linger on the live site.
Running it only prepares files locally; publishing still requires those generated files to reach
the configured Pages branch.

**The base path is part of the address.** A GitHub Pages *project* site is served from
`/<repository>/`, not from the domain root, so `astro.config.mjs` defaults to
`site: 'https://naiyern.github.io'` with `base: '/sufi-ilham/'`. Because of that, every link,
stylesheet, font, image, canonical, sitemap and RSS URL Astro emits carries the `/sufi-ilham/`
prefix. Building with the wrong base produces a page that loads with no styling and navigation
that 404s, so do not hand-edit generated HTML to "fix" paths — change the config and rebuild.

`robots.txt` and `site.webmanifest` are generated routes (`src/pages/robots.txt.ts`,
`src/pages/site.webmanifest.ts`) for the same reason: a static copy in `public/` froze the old
custom-domain URLs and a root-scoped manifest.

To move to an apex/custom domain later (e.g. `sufiilham.co.uk`), add the domain both in the
repository's Pages settings and as `public/CNAME`, then build with:

```bash
SITE_ORIGIN=https://sufiilham.co.uk SITE_BASE=/ npm run deploy
```

`SITE_ORIGIN` and `SITE_BASE` always override the defaults, so the same source can be published to
a custom domain or a repository subpath without editing files.

**Trailing slashes matter.** `<base>/<page>/` is the real URL and `<base>/<page>` redirects to it.
Do not add `privacy.html`, `terms.html` or `contact.html` redirect stubs to the root or `public/`:
GitHub Pages can serve such a stub for the extensionless URL too, causing a self-redirect loop.
The build verifier rejects redirect stubs and broken internal links.

For another static host, publish the generated `dist/` output (or the synchronized repository root),
not the Astro source tree alone.

## Signature features

- **Every cover is a physical book** — the original artwork is the front board of a real 3D
  object (cloth spine with the title set vertically, foil rules, page block, back board and a
  contact shadow). Thickness scales with the cover through container query units, so a 100px
  thumbnail and the 400px hero use the same component. Pointer movement turns the board a few
  degrees and drags the light with it; keyboard focus tilts the book too. Everything decorative
  is hidden from assistive technology, and `prefers-reduced-motion` renders a flat cover.
- **Author-led editorial homepage** — real portrait, latest-release card, live catalogue proof
  points, recently published books and a visible search field for the full index.
- **Reader’s guide** — a cover-led “Start here” page with four curated reading paths and direct routes into the archive.
- **Catalogue discovery** — multi-field search across titles, summaries, series and availability;
  genre/series filters; newest, alphabetical and page-count sorting; live result counts and reset
  recovery; keyboard-operable controls; dedicated book and series routes.
- **Series reading order** — previous and next book navigation on individual series titles.
- **Amazon handoff** — store links show a brief, cancellable book interstitial before opening the
  selected Amazon destination in a new tab.
- **Accessible interactions** — responsive navigation, command palette (`/` or `Cmd/Ctrl+K`),
  dialog focus handling, visible keyboard focus, large mobile targets and reduced-motion support.
- **Preferences that respect visitors** — deep-space astral styling (void stock, starlight ink, vermilion and gold light),
  and an ambient soundtrack that starts only after an explicit opt-in. The choice is remembered.
- **Static-site essentials** — generated metadata and structured data, RSS, sitemap, a styled 404,
  web manifest, and content that remains readable when JavaScript is unavailable.
- **Honest release requests** — the optional form opens a pre-filled WhatsApp message; it does not
  subscribe the visitor to an automated email list.

## The soundtrack

`public/sama.mp3` is an original ambient piece written for this site — nothing sampled,
every sound synthesised from scratch by `scripts/audio/sama.py` (regenerate with
`pip install -r scripts/audio/requirements.txt && python3 scripts/audio/sama.py`). It is a
slowly breathing **D-minor** bed in free rhythm with no fixed beat:

- a two-voice-per-pitch drone (D2–E4) whose swells each divide the loop, so the chord
  never lands in the same place twice within a listen
- a reed-like, band-limited harmonic stack over the drone root
- a quiet upper pad, including a B-flat colour that enters for the middle third
- filtered air and sparse struck bells (D-minor pentatonic), all sent through a
  synthetic hall

It runs exactly **3 minutes** (180 seconds, 112 kbps mono, ~2.5 MB) and loops seamlessly —
every slow oscillator completes whole cycles inside the loop and the reverb tail is
cross-folded into the head. New visitors start in silence; playback is an explicit opt-in,
the audio is not preloaded, and the preference is remembered across pages and visits.

## Recent improvements

- Installed UI/UX Pro Max and created the project-specific editorial design guide while keeping
  the existing warm palette and self-hosted type.
- Rebuilt the homepage opening as a dark ink-cover with a legible floating masthead, vivid author
  portrait, warm-paper release slip and stronger featured-book cards; the archive below stays on
  the established paper palette.
- Expanded the cinematic language across the whole homepage: an eight-scene chapter rail that becomes a touch-scrollable sticky strip on smaller screens, a latest-cover-lit release stage, tactile archive contact sheet, accent-graded series worlds, documentary author chapter and closing intertitle. Series cover art stays in the mobile scene; page transitions and motion honor reduced-motion settings, while sound stays opt-in.
- Removed the blocking first-visit welcome screen so visitors reach the author and books immediately.
- Turned the full index into a responsive, cover-led catalogue; search covers titles, transliterations
  and related metadata, while each tile remains a real book link when JavaScript is off.
- Rebuilt book and series detail pages around their actual covers, reading order, editions and related
  titles; series accents now come from the catalogue data. Shared route transitions, correspondence
  framing, legal title cards and the ink colophon carry the same cinematic finish beyond the homepage.
- Kept the latest-release feature and catalogue metrics data-driven, with search and filters visible
  beside the full book index.
- Expanded catalogue search to summaries and language metadata; added series filtering, three sort
  orders, live counts and no-results recovery, with forthcoming books kept at the end of every sort.
- Clarified Kindle Unlimited as subscription inclusion rather than “free,” and removed the
  unsupported “Most Talked About” popularity claim.
- Added `npm test` for generated-catalogue DOM regressions across combined filters, sorting,
  reset/no-results recovery, focus handling and responsive control rules.
- Improved keyboard and mobile behavior for navigation, command search, book details and forms;
  retained no-JavaScript content and reduced-motion handling.
- Updated the Privacy Policy and Terms to describe the WhatsApp request flow accurately: WhatsApp
  receives the pre-filled link when opened; the author receives the message only if the visitor
  sends it.
- Made `npm run deploy` replace old hashed `_astro/` bundles before copying the fresh static
  output, avoiding stale generated assets in the Pages root.
- Upgraded Astro and cleared the critical/high advisories in its Vite toolchain; CI now runs
  `npm audit --audit-level=high` on every change (a few moderate advisories remain inside
  Astro's build-time `svgo` chain, with no non-breaking fix published yet — they never reach
  visitors, as the shipped site is static files). Dependabot proposes weekly updates.
- Added `astro check` typechecking, build-time catalogue validation and HTML sanitisation
  (`src/data/catalogue-schema.ts`, `src/data/safe-html.ts`), a cross-platform deploy sync that
  deletes stale generated files, and unit tests for the upload server, portrait resolver,
  sanitiser, and verifier fixtures (`tests/logic.test.mjs`).

## Design direction and UI skill

The **UI/UX Pro Max** skill is installed project-locally at `.agents/skills/ui-ux-pro-max/`
for universal agent support. The skill is MIT-licensed; its source is
<https://github.com/nextlevelbuilder/ui-ux-pro-max-skill>. The working design guide is
`design-system/sufi-ilham/MASTER.md` plus page overrides for homepage, book detail and series detail:
a warm editorial archive that keeps the existing self-hosted type and paper/ink/vermilion palette
intact. If the skill files need refreshing, run
`npx ui-ux-pro-max-cli@latest init --ai universal` from the project root.

## The Maple Falls Romance series

Five small-town romances set in Maple Falls, Vermont. All five are available through Kindle
and Kindle Unlimited. The homepage features the series in its editorial spreads; the dedicated
series route is `/series/maple/`, with individual book-detail pages and a reading order.

| # | Title | ASIN | Pages | Published |
|---|---|---|---|---|
| 1 | The Bookshop at the End of Maple Street | B0HDSLBTX7 | 123 | 17 Aug 2026 |
| 2 | A Recipe for Maple Falls | B0HFKCQXS4 | 76 | 17 Aug 2026 |
| 3 | The Christmas Letters of Maple Falls | B0HFMFQW2C | 78 | 18 Aug 2026 |
| 4 | A Second Chance in Maple Falls | B0HFP1KFF1 | 68 | 18 Aug 2026 |
| 5 | A Wedding at the End of Maple Street | B0HFNWTV82 | 76 | 18 Aug 2026 |

Amazon series page: <https://www.amazon.com/dp/B0H7Q6GQPV>

## The Raven Ridge Pack

A complete paranormal shifter-romance trilogy set in Silver Creek, Colorado. Photographer
Lila Vance comes to town hunting a mystery wolf and finds her fated mate — Alpha Kaelan
Blackwood — a pack rebuilding after tragedy, and an old prophecy about the moon-born.
Books 1 and 3 are included in Kindle Unlimited; Book 2 is sold separately. The dedicated
series route is `/series/raven-ridge/`, with a reading order and individual book-detail
pages.

| # | Title | ASIN | Pages | Published |
|---|---|---|---|---|
| 1 | Claimed by the Alpha: A Fated Mates Paranormal Shifter Romance | B0HSLD5WR7 | 72 | 22 Nov 2026 |
| 2 | Shadow of the Rogue: A Raven Ridge Pack Shifter Romance | B0HSLN7N9P | 71 | 10 Dec 2026 |
| 3 | Moon's Legacy: A Paranormal Shifter Romance — The Finale | B0HSQPMP74 | 76 | 17 Dec 2026 |

Amazon series page: <https://www.amazon.com/dp/B0HSLGDLJ8>

## The Tithe Crown

A complete dark gothic romantasy trilogy. The Crown cuts magic from any soul that will not
declare it — and sends its own collectors after every shadow that hides. The homepage features
the series in its editorial spreads; the dedicated route is `/series/tithe/`, with a reading
order and individual book-detail pages.

| # | Title | ASIN | Pages | Published |
|---|---|---|---|---|
| 1 | The Shadow Tithe: A Dark Gothic Romantasy | B0HGBM3WX2 | 222 | 24 Aug 2026 |
| 2 | The Sea Tithe: A Dark Gothic Romantasy | B0HGF5G8QM | 247 | 25 Aug 2026 |
| 3 | The Crown Always Owns: A Dark Gothic Romantasy | B0HGG8N7VD | 260 | 25 Aug 2026 |

Amazon series page: <https://www.amazon.com/dp/B0HGBX47WJ>

## The River's Portion

A standalone literary novel of tawbah, debt, and the rights of the living, set in the fictional
town of Nahrabad. Included in Kindle Unlimited and also available in paperback.

| Title | Kindle ASIN | Paperback ASIN | Pages | Published |
|---|---|---|---|---|
| The River's Portion | B0HG5S4DG2 | B0HG787946 | 243 | 22 Aug 2026 (Kindle) / 23 Aug 2026 (paperback) |

**One note on the covers.** Local cover artwork and author photos live in `src/assets/` and
`public/images/`; many newer covers are served from Amazon's image CDN. The shared `Cover.astro`
component falls back to a typographic placeholder if a remote cover is slow or unavailable, so a
failed image does not break the layout.

## The Cartographers of Lost Tomorrows

A seven-book slow-burn romance and impossible-mystery saga. “Seven books. One harbor. Two
hundred years of kept promises — and every one of them is coming due.” Books 1–3 are published;
Books 4–7 are marked as forthcoming in the catalogue. The dedicated series route is
`/series/carto/`.

| # | Title | ASIN | Pages | Published |
|---|---|---|---|---|
| 1 | The Map of Tomorrow | B0HJH4MH5D | 272 | 11 Sept 2026 |
| 2 | The Tide of Unmade Days | B0HJMJWG6S | 219 | 12 Sept 2026 |
| 3 | The Compass of the Dead | B0HJNDGLH1 | 268 | 13 Sept 2026 |
| 4 | The Library of Drowned Days | — | — | Coming soon |
| 5 | The Seven Unwritten Days | — | — | Coming soon |
| 6 | The Last Cartographer | — | — | Coming soon |
| 7 | The Future We Buried | — | — | Coming soon |

Amazon series page: <https://www.amazon.com/dp/B0HJHF6Y1P>

## The Song of the Unbroken Sky

A complete mythic-romance trilogy of Valen and Elora — devotion, destiny, and the melody
that awakens the living earth. The dedicated series route is `/series/song/`, with all three
books linked in reading order.

| # | Title | ASIN | Pages | Published |
|---|---|---|---|---|
| 1 | The Eden of Sunspire | B0HHZN5D7P | 96 | 6 Sept 2026 |
| 2 | The Citadel of Sapphire Seas | B0HJ1JQRMT | 93 | 7 Sept 2026 |
| 3 | The Chariot of Peace | B0HJ1R5LY6 | 80 | 7 Sept 2026 |

Amazon series page: <https://www.amazon.com/dp/B0HHWGYSPL>

## The Quiet Tenancy

A standalone psychological thriller. Cassie Adler is paid to live ninety days in a Brooklyn
Heights brownstone and notice everything — then the house starts keeping a schedule of its own.
Available on Kindle and in paperback, with Kindle Unlimited. It shares its publication day with
*The Spare Key Summer* (21 Sept 2026); the catalogue’s newest books are the Raven Ridge Pack trilogy (November–December 2026),
ending with *Moon’s Legacy* on 17 December 2026.

| Title | Kindle ASIN | Paperback ASIN | Pages | Published |
|---|---|---|---|---|
| The Quiet Tenancy | B0HKK6RFRS | B0HKKKG6RM | 278 | 21 Sept 2026 |

## The Spare Key Summer

A standalone contemporary romance novel (not a series): Nora Sullivan returns to Milwaukee
for one summer and meets Eli Mercer. It is available in Kindle and paperback editions and remains
listed in the searchable catalogue alongside the other recently published books.

| Title | Kindle ASIN | Paperback ASIN | Pages | Published |
|---|---|---|---|---|
| The Spare Key Summer | B0HKHL8D6Q | B0HKKCX4H9 | 234 | 21 Sept 2026 |

## Published catalogue: 36 titles

The catalogue currently contains **35 Amazon-linked titles and one free online Urdu novella**
(36 published in total; four forthcoming Cartographers titles make 40 entries).
Page counts and edition details below follow `src/data/books.json`; the full live record is the
source of truth when a retail listing changes.

1. **Darya Ka Aik Hissa** (دریا کا ایک حصہ) — Urdu novella · free to read online
2. **Nasruddin Ki Tedhi Tarazu** (नसरुद्दीन की टेढ़ी तराज़ू) — Hindi historical-folkloric novel · Kindle
3. **The Quiet Tenancy** — 278 pp · psychological thriller · Kindle and paperback
4. **The Human Operating Manual** — 383 pp
5. **Moh Tera Prem: Where Attachment Ends and Love Begins** — 211 pp
6. **PREM: The Ancient Path of Selfless, Unconditional Love** — 285 pp
7. **Laozi: The Man Who Disappeared into the Dao** — 318 pp
8. **The Wall Was a Gesture** — 334 pp
9. **The Map Is Finished** — 320 pp
10. **NeuroFocus Protocol** — 362 pp
11. **Fractured Time** — 56 pp
12. **Belief Unveiled** — 66 pp
13. **The Infinite Classroom** — 76 pp
14. **The River's Portion** — 243 pp · paperback edition also listed
15. **The Bookshop at the End of Maple Street** — 123 pp · Maple Falls #1
16. **A Recipe for Maple Falls** — 76 pp · Maple Falls #2
17. **The Christmas Letters of Maple Falls** — 78 pp · Maple Falls #3
18. **A Second Chance in Maple Falls** — 68 pp · Maple Falls #4
19. **A Wedding at the End of Maple Street** — 76 pp · Maple Falls #5
20. **The Shadow Tithe** — 222 pp · Tithe Crown #1
21. **The Sea Tithe** — 247 pp · Tithe Crown #2
22. **The Crown Always Owns** — 260 pp · Tithe Crown #3
23. **The Map of Tomorrow** — 272 pp · Cartographers #1
24. **The Tide of Unmade Days** — 219 pp · Cartographers #2
25. **The Compass of the Dead** — 268 pp · Cartographers #3
26. **The Eden of Sunspire** — 96 pp · Unbroken Sky #1
27. **The Citadel of Sapphire Seas** — 93 pp · Unbroken Sky #2
28. **The Chariot of Peace** — 80 pp · Unbroken Sky #3
29. **The Spare Key Summer** — 234 pp · standalone contemporary romance
30. **First Person Singular: The Science and Mystery of Being You** — 200 pp · consciousness and philosophy
31. **The Caregiving Launch Plan: Your First 90 Days** — 224 pp · caregiving guide
32. **The Ninth Bell** — 303 pp · The Nine Hours #1
33. **More Than a Symbol** — 503 pp (Kindle) / 386 pp (paperback) · society, belief and freedom
34. **Claimed by the Alpha** — 72 pp · Raven Ridge Pack #1 (Kindle Unlimited)
35. **Shadow of the Rogue** — 71 pp · Raven Ridge Pack #2
36. **Moon's Legacy** — 76 pp · Raven Ridge Pack #3, the finale (Kindle Unlimited)

### Forthcoming (not included in the 36 published titles)

- *The Library of Drowned Days*
- *The Seven Unwritten Days*
- *The Last Cartographer*
- *The Future We Buried*

## Contact

Phone / WhatsApp: **+91 62017 57330** · Bihar, India · Available worldwide
Instagram: **@Sufiilham07** (author) · **@naiyer_fx** (personal)

## Main portrait — exact image workflow

The build-time resolver selects the first existing file in a fixed priority order —
`public/images/sufi-ilham-portrait.{png,jpg,jpeg,webp}` (png > jpg > jpeg > webp) — regardless
of file timestamps, which git checkouts do not preserve. Normally exactly one variant exists;
if several do, the build warns and names the ignored ones. The source bytes are not processed
during build; CSS may crop the portrait to fit the hero or gallery frame on screen.

- Replace locally with `node scripts/replace-portrait.mjs /path/to/photo.png`, then run
  `npm run deploy`. The script copies the original bytes into the source, public and legacy image
  locations, removes stale portrait variants, and verifies the content really is the image
  type its extension claims.
- Or use the intake page: `npm run upload:photo` (loopback-only by default; see the header of
  `scripts/upload-server.mjs` for the token required to bind a network interface).
- Optional GitHub automation: copy `docs/rebuild-on-photo-upload.yml` to
  `.github/workflows/` to rebuild and commit the generated site when a portrait changes. Review
  the workflow's write permission and branch behavior before enabling it.
