# Tebak Plat redesign audit

Based on `main` at `236e0a8f2a1ce6470ac7f0c96c74e9298cf7b658`.
Branch: `feat/unslop-redesign`. PR #2's branch is untouched. The merged plate work from PRs #2 and #3 is preserved from `main` at `3ec2c52`.

The plate leads the game, the thermal receipt leads the result, and the lookup field borrows the plate's type. Everything around those objects uses quiet grouped surfaces. Inter, DotGothic16, Patungan's blue, and the existing cool neutral ramp remain the materials.

## The unslop pass

- **Squint test:** the baseline had several competing introductions and control rows. The finished game has one plate, one question, one answer group, and one primary action.
- **Subtract first:** removed the badge, eyebrow, title dot, tab strip, stage labels, stage captions, stacked stats, lookup icon tile, filler copy, standalone copy action, and always-visible share fallback.
- **Color:** retained the existing neutral/brand ramps and theme remaps. Blue marks the current progress segment and correct answer. Paper colors already used by the receipt now have shared tokens; no hue was added.
- **Type:** title 36px, question/result heading 24px, answer rows and primary actions 17px, secondary controls 15px, metadata 13px. Dynamic numbers use tabular figures. Object lettering stays on paper/plate surfaces.
- **Layout:** reading content aligns left. Plate and receipt objects stay centered. One control row precedes the plate. Result actions follow the receipt. Long answer names and result tags have reserved space.
- **Decoration:** grouped answers have one tint and separation hairlines. The segmented thumb has no shadow. Sheet and toast have no shadow. Only the existing physical plate and paper objects carry shadows.
- **Iconography:** Lucide at stroke width 2 replaces the feedback, receipt, and streak glyphs. The streak is now a number. Keyboard hints appear only with a fine pointer or keyboard focus.
- **Copy:** short Indonesian labels describe the action or outcome. Single-region lookup scopes no longer repeat the heading. Source document titles are preserved verbatim.
- **Motion:** plate deal settles at −8px, +3px, 0 in 340ms; keyboard play stays instant. The segmented thumb keeps its 220ms curve. The native sources sheet uses a 400ms spring with zero bounce and a 280ms exit. Reduced motion keeps immediate state feedback. Correct-answer haptics remain unchanged.
- **Looking designed by someone:** the repeated choice is the license plate → answer paper → thermal receipt sequence. The surrounding UI never impersonates another physical object.

Final audit answers:

1. **What would make a designer suspect a model built this?** Nothing remains from the audited template tells. This is a visual judgment based on the captured states, not a claim about authorship.
2. **The one choice a competitor couldn't copy-paste:** Tebak Plat's plate-to-paper reveal and thermal result receipt, tied together with Patungan's object typography and Evan's neutral/blue palette.

## All 17 findings

| # | Before → after |
| --- | --- |
| 1 | Centered reading content → left-aligned intro, question, result summary, lookup, sources, and footer; centered objects. |
| 2 | Badge + eyebrow + dotted title + two-line intro → title and one sentence; the first plate fits above the fold. |
| 3 | Mostly 13px interactive text → 36/24/17/15/13 type scale with 17px options. |
| 4 | Filler instructions, quips, and captions → specific question, feedback, labels, and privacy copy. |
| 5 | Emoji and Unicode icons → one Lucide icon set; no decorative streak icon. |
| 6 | Tabs, mode toolbar, daily pill → one row with Indonesia/Dunia, Harian, and Cek plat. |
| 7 | Uppercase mode and stage labels plus a duplicate question → one sentence-case question. |
| 8 | Counter + progress segments + score denominator → one segmented progress indicator, a compact score, and streak. |
| 9 | Three divided stat columns → one live streak beside progress; persistent best appears on the result. |
| 10 | Per-round illustration captions → explanations in the sources sheet. |
| 11 | Four bordered answer cards and 10px tags → one tinted group, separation hairlines, 17px names, 15px result tags, reserved tag space. |
| 12 | Repeated keyboard help → shown before the first answer, only with a fine pointer. |
| 13 | Next action outside the mobile thumb zone → full-width Lanjut/Lihat hasil, sticky with safe-area padding on mobile. |
| 14 | Emoji feedback plus a source action alongside it → one feedback sentence; the source link lives on the answer paper. |
| 15 | Quip, receipt, three actions, permanent fallback → receipt, score/best, Bagikan, Main lagi; native share → clipboard → conditional manual text. |
| 16 | Search icon tile and centered lookup card → plate-style DotGothic16 input, plain region hierarchy, source link, and privacy text. |
| 17 | Long inline sources and divided footer → native modal sheet with inset 8px, radius 20px, grip and 44px close; one compact footer line. |

## Verification

- `pnpm lint`: passed.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm build`: passed.
- `pnpm test:tebak-plat`: 89 passed (game and plate geometry).
- `TEBAK_TEST_URL=http://localhost:3003 TEBAK_OFFLINE_TEST=1 pnpm test:tebak-plat:e2e`: 16 passed, including offline reload and all four plate geometry/backdrop checks.
- Lighthouse 12.8.2 mobile accessibility: **100**.
- Axe across all 20 screenshot states: zero violations in light/dark and mobile/desktop.
- All screenshot states: no horizontal overflow.
- Browser assertions cover a single primary action, one control row, first plate and Next action within the viewport, stable answer/round layout, keyboard focus, the sheet, sharing failure/cancellation, and preserved URL/OG/offline behavior.

`plate.tsx`, `plate-frame.tsx`, `plate-geometry.ts`, `game.ts`, data files, the service worker, and OG route match the merged `main`. The UI uses the active `PlateFrame` aspect ratio, keeps the plate backdrop, and preserves the rendered lookup plate and sixth craft entry. Conflicts in app markup, sizing CSS, and browser selectors were resolved without removing either PR's tests.

## UI review and production prep

Verdict: **Ship for preview review.** No automated blockers remain. Device checks below remain necessary before production approval.

| Lane | Finding → applied fix |
| --- | --- |
| A. Accessibility | Inline sources lacked modal focus behavior → native `showModal`, Escape, Tab boundary wrapping, focus restoration, and suppressed game shortcuts inside the sheet. Lookup navigation moves keyboard focus into the new view. Feedback and toast live regions stay mounted. |
| C. Mobile | Small interactive type and stacked controls → 44px targets, readable rows/tags, one control row, sticky Next, safe-area padding, and keyboard-resizing viewport. Hover effects remain capability-gated; content stays selectable. |
| F. Motion | Decorative glyph animation and rotated deal → numeric streak and short physical settle; transform/opacity only, with keyboard and reduced-motion paths. Sheet motion is interruptible. |
| Layout stability | Selected tags could rewrap region names → fixed tag allocation and two-line row space. Both target viewport sizes show the first plate and Next action. |
| Theming | Dark sheet had the same fill as its backdrop → shared tinted stage surface, no additional shadow or border. |
| Copy | Region scope repeated its heading → show only additional scope entries. |

Needs a device:

- On an iPhone and a mid-range Android, check safe-area clearance, browser chrome, touch feedback, input zoom, and the keyboard with lookup open.
- With VoiceOver/TalkBack, listen through a round, answer feedback, lookup errors, and the sheet; verify the focus return after closing it.
- Confirm native share, cancellation, clipboard fallback, and the 8ms correct-answer vibration on supported hardware.
- Open/close the sheet quickly and advance rounds on a slower phone; check for dropped frames. Verify the installed/offline experience.

Needs a human: Evan's visual review of the screenshots and preview before any merge or deployment.

## Screenshots

Viewport sizes are 390×844 and 1280×800. Mobile captures use touch capability emulation. Finished captures use the local production build, not a deployed site. Baseline captures use the original main checkout's development server.

| State | Mobile light | Mobile dark | Desktop light | Desktop dark |
| --- | --- | --- | --- | --- |
| Baseline | [View](screenshots/baseline-mobile-light.png) | [View](screenshots/baseline-mobile-dark.png) | [View](screenshots/baseline-desktop-light.png) | [View](screenshots/baseline-desktop-dark.png) |
| Round | [View](screenshots/mobile-light-round.png) | [View](screenshots/mobile-dark-round.png) | [View](screenshots/desktop-light-round.png) | [View](screenshots/desktop-dark-round.png) |
| Answer | [View](screenshots/mobile-light-answer.png) | [View](screenshots/mobile-dark-answer.png) | [View](screenshots/desktop-light-answer.png) | [View](screenshots/desktop-dark-answer.png) |
| Result | [View](screenshots/mobile-light-result.png) | [View](screenshots/mobile-dark-result.png) | [View](screenshots/desktop-light-result.png) | [View](screenshots/desktop-dark-result.png) |
| Lookup | [View](screenshots/mobile-light-lookup.png) | [View](screenshots/mobile-dark-lookup.png) | [View](screenshots/desktop-light-lookup.png) | [View](screenshots/desktop-dark-lookup.png) |
| About | [View](screenshots/mobile-light-about.png) | [View](screenshots/mobile-dark-about.png) | [View](screenshots/desktop-light-about.png) | [View](screenshots/desktop-dark-about.png) |
