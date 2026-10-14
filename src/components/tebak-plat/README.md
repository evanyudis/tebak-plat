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

The foundation follows Patungan's: Inter only, neutral colours, black primary buttons with white text (inverted in dark mode) and a neutral focus ring. In this app that means a tonal grey secondary button, a 2 px focus ring with 2 px offset, 44 px minimum targets, and one type scale (36 / 24 / 20 / 17 / 15 / 13 px; the result score is 64 px). Radii: pill controls, input 12 px, grouped list 16 px, card 20 px. Inter is locally bundled with optional font display for a stable first paint on slow connections. Dark mode remaps semantic roles.

Derived tokens: `--tp-stage` = ink 4% + background; `--tp-track` = ink 6% + background; `--tp-correct-surface` = ink 9% + background; `--tp-card` is the raised answer and input surface. The only hue is `--tp-danger`, used for the lookup error. Icons and words identify right and wrong answers; copied share text uses the requested green/red emoji grid.

Page structure follows Patungan: a sticky translucent header (title and a 44 px theme toggle on the left, "Cek plat" on the right, safe-area top inset) and a sticky bottom bar holding the screen's CTA with a safe-area bottom inset. Both fall back to a solid background under `prefers-reduced-transparency`. The footer link to `/craft` is hidden (`SHOW_CRAFT_LINK`); the route still exists.

The plate stays visible after answering. The explanation (status, name, code or series, and a 44 px "Lihat sumber" link) opens in a neutral card below the stage, growing to its own height through a `0fr → 1fr` grid row, so a wide foreign plate can no longer clip it. On "Lanjut" the old plate exits with its own content (140 ms ease-in) before the next one enters (`AnimatePresence mode="wait"`). The deck keeps the old plate's size until that exit ends. Reduced motion overlaps both plates and cross-fades them over 180 ms.

Plate deal uses a 400 ms, zero-bounce spring; the mode thumb uses 220 ms `cubic-bezier(0.32,0.72,0,1)`; press is 150 ms with scale 0.97. Repeated counters use 150 ms. The result card and its actions enter on `--tp-spring`, a critically damped spring (response 0.4 s) sampled into CSS `linear()` over 500 ms, and the ten answer dots follow 30 ms apart. Reduced motion swaps movement for short opacity cross-fades (plate deal, answer card, sheet, result). Keyboard play completes instantly and suppresses vibration. No animation blocks answer selection. The international plate's aspect ratio changes through a fixed-size crossfade slot, avoiding a layout animation.

The OG renderer uses Inter at 400 and 600, instanced from the bundled variable font into static TTFs for Satori, with the sRGB conversions of the neutral tokens: ink `#0f1215`, card `#eef0f3`, background `#f9fafb`.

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
