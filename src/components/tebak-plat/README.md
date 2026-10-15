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

Today uses `Asia/Jakarta`. Invalid daily dates fall back to free play. Changing modes starts that mode's challenge from round one. Main lagi starts a new free challenge. A completed daily challenge locks its chip for that mode until Jakarta midnight; completion also refreshes across tabs.

## Design and motion

The foundation follows Patungan's: Inter only, neutral colours, black primary buttons with white text (inverted in dark mode) and a neutral focus ring. In this app that means a tonal grey secondary button, a 2 px focus ring with 2 px offset, 44 px minimum targets, and one type scale (36 / 24 / 20 / 17 / 15 / 13 px; the result score is 64 px). Radii: pill controls, input 12 px, grouped list 16 px, card 20 px. Inter is locally bundled with optional font display for a stable first paint on slow connections. Dark mode remaps semantic roles.

Derived tokens: `--tp-stage` = ink 4% + background; `--tp-track` = ink 6% + background; `--tp-correct-surface` and `--tp-wrong-surface` tint the stage green and red for answer outcomes; `--tp-card` is the input surface. `--tp-danger` identifies lookup errors. Icons and words identify right and wrong answers; copied share text uses the requested green/red emoji grid.

Page structure follows Patungan. The app route is one fixed `100dvh` screen (`.tp-screen`); the document never scrolls. The header sits at the top (title and 44 px theme and sound toggles on the left, "Cek plat" on the right, safe-area top inset). The bottom bar (the screen's CTA) and the footer sit at the bottom, and the footer carries the safe-area bottom inset. Everything between them is `.tp-body`, the only element allowed to scroll. The plate stage grows into whatever height is left (`flex-grow`), capped at `clamp(160px, 26dvh, 220px)` on phones and `clamp(160px, 32dvh, 300px)` from 521 px wide. The 160 px floor stays above the tallest deck, so the cap never clips a plate, and a larger frame never adds scroll. The keyboard hint's line is reserved on pointer devices, so the stage doesn't jump when the hint goes away. Height steps keep the middle area from scrolling: ≤820 px hides the intro and sets options to 56 px; ≤760 px hides the keyboard hint; ≤700 px tightens the header, toolbar and stage, sets options to 52 px and the CTA to 48 px; ≤600 px sets options to 44 px. At 320×568 the middle area still overflows by about 26–62 px and scrolls internally. A scroll-driven mask fades its bottom edge only while there is more to scroll. The footer link to `/craft` is hidden (`SHOW_CRAFT_LINK`); the route still exists.

The plate stays visible after answering. The question and the answer card share one grid cell under the plate (`.tp-prompt`), so answering swaps the question for the card without moving the options. The feedback row shows the name, Betul or Jawaban benar, the Indonesian code when applicable, and a 44 px "Lihat sumber" link; below 400 px the link reads "Sumber" and keeps "Lihat sumber" as its accessible name. On "Lanjut" the old plate exits with its own content (140 ms ease-in) before the next one enters (`AnimatePresence mode="wait"`). The deck keeps the old plate's size until that exit ends. Reduced motion overlaps both plates and cross-fades them over 180 ms.

Plate deal uses a 400 ms, zero-bounce spring; the mode thumb uses 220 ms `cubic-bezier(0.32,0.72,0,1)`; press is 150 ms with scale 0.97. Repeated counters use 150 ms. The result card and its actions enter on `--tp-spring`, a critically damped spring (response 0.4 s) sampled into CSS `linear()` over 500 ms, and the ten answer dots follow 30 ms apart. Reduced motion swaps movement for short opacity cross-fades (plate deal, answer card, sheet, result). Keyboard play completes instantly and suppresses vibration. No animation blocks answer selection. The international plate's aspect ratio changes through a fixed-size crossfade slot, avoiding a layout animation.

The OG renderer uses Inter at 400 and 600, instanced from the bundled variable font into static TTFs for Satori, with the sRGB conversions of the neutral tokens: ink `#0f1215`, card `#eef0f3`, background `#f9fafb`.

The five standalone craft components at `/craft` have no game state or local imports; copy them into a React/Next app with `motion` installed. Each has its own MDX story and live demo. Their fonts inherit from the host application.

## Sound

UI SFX 0.4.0 uses the `arcade` pack. The game has no music or existing audio;
short, distinct cues reinforce answers and the ten-round progression without
changing the neutral visual design. Reviewed all twelve packs in the
[catalog](https://uisfx.com/uisfx-catalog.json): `minimal` and `mechanical` are
more utilitarian; `glass`, `cinematic`, and `studio` lean toward premium media;
`dreamy`, `organic`, and `zen` lean toward calmer experiences; `scifi` implies
a futuristic interface. The strongest candidates were `arcade` (clear game
feedback), `rubber` (playful tactile rebound), and `soft` (friendly, rounded
feedback). `arcade` has the shortest rendered success cue of these three and a
crisp 8-bit character that suits repeated guesses and streaks. Local MP3 preview
was attempted but the environment's audio queue was unavailable; no listening
evaluation is claimed. API and lifecycle follow the
[integration guide](https://uisfx.com/docs/agent-guide.md?pack=arcade).

| Event | Cue |
| --- | --- |
| Correct guess | `success` |
| Every third consecutive correct guess | `streak` (replaces `success`) |
| Wrong guess / invalid lookup | `error` |
| Valid lookup | `success` |
| Next round / final results | `forward` / `complete` |
| Restart or switch daily/free challenge | `start` |
| Change game mode | `select` |
| Open lookup / return to game | `open` / `back` |
| Open / close About sheet | `open` / `close` |
| Dark / light theme | `toggle-on` / `toggle-off` |
| Enable sound | `toggle-on`; disabling is immediately silent |
| Native share resolves / clipboard write resolves | `send` / `copy` |
| Share and clipboard fallback fail | `error`; share cancellation stays silent |

The header's **Suara permainan** toggle persists enabled state in `tp-sound`
local storage; **Volume suara permainan** in the About sheet persists volume.
Defaults are enabled with master volume 0.7. Storage denial keeps preferences
in memory. Reduced motion does not mute audio. Typing, hover, source links,
volume adjustments, disabled actions, and background events stay silent.

`sound.ts` owns one lazy browser player, unlocks it synchronously from user
intent, suppresses async outcomes until unlock, and handles null playback
handles. It stops active audio and invalidates pending outcomes on mute and
game navigation. App teardown destroys the player and its library-owned audio
context; immediate Strict Mode remounts reuse the player. There are no loops:
gameplay and lookup are synchronous, and the native share dialog does not need
a continuous sound. Unit tests cover SSR, persistence, unlock, stale outcomes,
and teardown; browser tests check actual generated audio buffers and semantic
mapping alongside keyboard/pointer behavior and async share results.

Changed files: `app.tsx` (event mapping and preferences UI), `sound.ts` (shared
player and preferences), `sheet.tsx` (slider in the keyboard focus cycle),
`tebak-plat.css` (settings styling), this README, root `package.json` and
`pnpm-lock.yaml`, and `tests/tebak-plat/{sound.test.ts,sound.spec.ts,browser.spec.ts,playwright.config.ts}`.
The existing clipboard browser test now explicitly disables native share and
waits for the copy result, so it exercises its intended fallback on macOS Chrome.

Verification: formatting of the new service and tests, TypeScript, ESLint, 98
unit tests, and production build passed. With offline verification enabled,
The initial SFX verification passed 20 browser tests, including three sound tests. The remaining
`active backdrop morphs with the plate and reduced motion switches instantly`
test fails with the same expected/actual dimensions on an untouched checkout
of main (`011a3b4`), independently of these sound changes. Audio listening and
real phone verification remain unavailable in this environment.

After integrating merged PR #7 (`e96bc0e`), 98 unit tests, TypeScript, ESLint,
formatting of the updated sound test, and the Webpack production build passed.
The default Turbopack build stalled during compilation. The browser run passed
24 tests, including all four SFX checks, daily completion and offline play;
the same pre-existing geometry test remains the only failure. Completed daily
controls and cross-tab completion refreshes stay silent, and selecting an
available daily challenge plays one `start` cue.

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
