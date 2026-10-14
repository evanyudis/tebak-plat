# Tebak Plat

A standalone mobile-first game at `/tebak-plat`, built with Next.js App Router, TypeScript, Tailwind and `motion/react`.

## Play

Ten unique plates, four choices each. Correct guesses add one point and extend the current streak; a wrong guess resets it. Best streak is stored separately for each mode on this browser. Games are not timed. Keyboard shortcuts 1–4 choose an answer; Enter on the continue button advances. Results can be copied or shared with the Web Share API, with manual text/link fallback.

The default is Indonesian regions. International mode has 20 country designs. Indonesian data includes 50 verified regional codes. Plate digits and suffixes are invented format examples, not actual vehicle records. The lookup only identifies the prefix registration area. No owners, vehicle data, taxes, OCR, login, database, analytics, or leaderboard.

## Run and check

From the repository root:

```sh
pnpm install
pnpm dev              # localhost:3000
pnpm test:tebak-plat
pnpm exec next typegen
pnpm exec tsc --noEmit
pnpm test:tebak-plat:e2e
pnpm build
```

Browser tests default to a running server at localhost:3000 and Chromium at `/usr/bin/chromium`. Set `TEBAK_TEST_URL` and `CHROMIUM_PATH` for another environment. Offline caching runs only in production. Run `pnpm start`, then `TEBAK_OFFLINE_TEST=1 pnpm test:tebak-plat:e2e`.

## URLs

- `/tebak-plat?d=2026-10-13` — daily deterministic game, using the same date on every device.
- `/tebak-plat?mode=negara&d=2026-10-13` — same country challenge.
- `/tebak-plat?seed=anything` — reproducible free game; a missing seed gets a browser-generated random one persisted to the URL.
- `/tebak-plat?cek=L1234AB` — prefix lookup. `B 1 RI` is accepted syntactically and resolves B; it does not assert a specific vehicle's identity.
- `r=1101110111` — ten shared result bits. The recipient sees a friend's score but starts a fresh challenge. The OG image derives score and best streak from those same bits.
- `v=v1` — data version. Keep v1 datasets stable once published so historical seeds continue to reproduce.

Today uses `Asia/Jakarta`. Invalid daily dates fall back to free play. Changing modes starts that mode's challenge from round one. Restarting a daily challenge keeps its seed; free replay creates a new seed.

## Design and motion

Inter UI is locally bundled with optional font display for a stable first paint on slow connections; DotGothic16 in receipt modules. The receipts use Google Fonts’ 10 KB Latin WOFF2 subset, locally bundled with its OFL licence. This avoids the 145 font-face rules emitted by the complete Japanese Google Fonts stylesheet. The supplied brand and neutral ramps are literal copies of the portfolio tokens; dark mode remaps semantic roles. Pill controls, 44 px targets, stage radius 20 px, card radius 16 px, blue focus ring 2 px with 3 px offset, thermal paper and zigzag receipt edge.

Derived tokens: `--tp-stage` = ink 4% + background; `--tp-track` = ink 6% + background; `--tp-accent-surface` = brand 8% + background. There are no new success/error colours. Icons and words identify results; copied share text uses the requested green/red emoji grid.

Plate deal and reveal use 400 ms, zero-bounce springs; the mode thumb uses 220 ms `cubic-bezier(0.32,0.72,0,1)`; press is 150 ms with scale 0.96. Repeated counters use 150 ms. Reduced motion and keyboard shortcuts complete instantly and suppress vibration. No animation blocks answer selection. The international plate's aspect ratio changes through a fixed-size crossfade slot, avoiding a layout animation.

The OG renderer uses the same DotGothic16 Latin glyphs, bundled in TTF format for Satori, and the exact sRGB conversions of the supplied tokens: paper `#f8f7f1`, ink `#2b2b2b`, background `#f9fafb`.

The five standalone craft components at `/craft` have no game state or local imports; copy them into a React/Next app with `motion` installed. Each has its own MDX story and live demo. Their fonts inherit from the host application.

## Offline and privacy

A service worker scoped to `/tebak-plat` caches the game shell and loaded first-party scripts, styles and fonts. After the first completed online load, play and lookup can reload offline with any mode or seed. Share and OG requests need connectivity. No remote source fetch occurs while playing; all source data is bundled. The sole server route creates a stateless PNG from URL result bits.

The standalone layout includes no analytics.

## Sources and limits

See the root `SOURCES.md` for every primary reference, cross-check, access date, licence note and known conflict. Source links appear in answer feedback and the About section. Suffix mode is deliberately absent, and ambiguous/recoded regions are excluded. Illustrations use generic fonts and simplified shapes, without official emblems. Indonesian plates use white backgrounds with black lettering.

## Verification

The prior local verification passed 83 unit/data tests and 8 production browser tests. The mobile Lighthouse audit scored accessibility 100 and performance 86; the 95 performance goal remains open. These are prior measurements, not a new audit of this repository.


## Pressed plate component

`Plate` is a single responsive SVG. Props: `text`, optional verified `world`, `model="private" | "legacy"`, illustrative `validity="MM · YY"`, and `tilt` (default true). Native SVG attributes and refs pass through. The Indonesian blank is 430 × 135, with the main cap height at 55% of its height. D-DIN paths are bundled with their licence; the metal uses a static height-map lighting filter and a faint brush texture. Pointer rotation and sheen use motion values and the existing 400 ms / zero-bounce spring. Tilt is mouse-only and disabled for reduced motion.

Lookup reuses Plate above the registration area. The sixth `/craft` entry previews current and old Indonesian models and sourced international designs. Copy includes labelled source files, their data dependencies, unchanged glyph outlines and the font licence. Country distractors share face/letter colours where possible; Polish temporary, Romanian provisional and Bulgarian repeater designs provide red-lettered alternatives to Belgium. Original v1 answer data and daily plate sequences are unchanged.
