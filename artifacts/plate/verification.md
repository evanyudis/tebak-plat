# Plate verification

14 October 2026. Scoped to Plate, its required lookup/craft integration, reveal text, sourced layout tokens and matching distractors. `game.ts`, both original datasets and the DS colour declarations are unchanged.

- `pnpm build`: passed.
- `pnpm test:tebak-plat`: 88 passed, including original game/data cases and sourced-layout/distractor invariants.
- `TEBAK_TEST_URL=http://localhost:3003 TEBAK_OFFLINE_TEST=1 pnpm test:tebak-plat:e2e`: 10 passed, including reduced motion, current/old model preview, copy bundle, lookup, offline reload, keyboard gameplay and axe AA checks in both themes.
- Scoped ESLint and `git diff --check`: passed.
- `tnkb-1x.png` and `tnkb-2x.png`: same B 1459 ZOD plate at 430 CSS px and device scale factors 1 / 2.
- `lookup.png`: the plate above the registration area.
- Motion sampling in an isolated production Chromium session: 179 measured display intervals after warm-up, median 16.7 ms, p95 16.8 ms, zero intervals over 25 ms. The interval record is `motion-check.json`. A separate first-load layout observer recorded CLS 0. These are desktop headless-browser measurements, not a physical Android or iOS claim.

The main outlines are unchanged D-DIN Condensed Bold, with original cap height scaled to 74.25 / 135 (55%). The validity row uses D-DIN Condensed Regular. Glyph lighting is static, based on alpha height maps; the whole plate and a separate sheen move through motion values without React updates per frame. Tilt has a four-degree vector bound, uses the existing 400 ms / zero-bounce spring and only runs for a fine mouse pointer. Reduced motion has static lighting and no pointer transform.

National fonts in international designs are documented visual substitutes. No claim of exact legal TNKB/security reproduction is made. Three newly sourced red-lettered examples (Polish temporary/export, Romanian provisional, Bulgarian luggage-rack repeater) are additional distractors and craft previews. Original v1 answers and daily plate sequences remain unchanged.

## Review result

No unresolved interaction or accessibility blocker was found in the scoped diff. Reveal text changed from `oklch(0.29 0 0)` to the existing `--neutral-950` token on the existing paper colour; AA checks pass in both themes. The global design tokens were not edited. Obsolete plate card/shadow styling was removed.

Needs a device: move a mouse/trackpad across the plate on representative hardware and check for frame drops; on iOS/Android confirm scrolling and the reduced-motion preference remain unaffected. Photographic resemblance is a visual judgement: the 1x/2x screenshots are included for review.
