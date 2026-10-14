Plate geometry acceptance fixtures

Open `/craft/plate-geometry?debug=1`. ID is 430 × 135 mm, EU is 520 × 110 mm, and the explicitly labelled US fixture is 305 × 152 mm. US is a size fixture only; country records and game logic are unchanged.

Each plate is one SVG. The single rim has a 2 mm stroke, centred 5 mm from each viewBox edge, leaving equal 4 mm visible insets. EU bands meet the rim's inner edge without overlapping its stroke. Text anchors reserve both bands. Rivets sit symmetrically inside the face. Both filter regions use the full physical viewBox with userSpaceOnUse.

The backdrop uses the active plate's physical dimensions, centre and −2° rotation. Its same-aspect blank is uniformly scaled and clipped to an equal 3 mm overhang. Front and backdrop are inside the same SVG, so they share the frame's 400 ms, zero-bounce layout spring. Reduced motion switches immediately.

`geometry-{320,768,1280}-{1,2}x.png` are Chromium production-build captures with 1 CSS px debug grid strokes. Each screenshot includes all three variants. `measurements.json` records actual SVG sizes and initial CLS: zero for all six viewport/DPR combinations. Grid cells are 10 mm in physical SVG coordinates.
