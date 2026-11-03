import { Easing, interpolate, spring } from "remotion";

// Colours copied from src/components/tebak-plat/tebak-plat.css (light theme).
export const color = {
  bg: "oklch(0.985 0.002 254)",
  ink: "oklch(0.18 0.008 254)",
  muted: "oklch(0.42 0.014 254)",
  faint: "oklch(0.55 0.016 254)",
  line: "color-mix(in oklab, oklch(0.18 0.008 254) 18%, transparent)",
  stage: "color-mix(in oklab, oklch(0.18 0.008 254) 4%, oklch(0.985 0.002 254))",
  track: "color-mix(in oklab, oklch(0.18 0.008 254) 6%, oklch(0.985 0.002 254))",
  progressCurrent: "color-mix(in oklab, oklch(0.18 0.008 254) 40%, oklch(0.985 0.002 254))",
  correct: "color-mix(in oklab, oklch(0.6 0.14 155) 12%, color-mix(in oklab, oklch(0.18 0.008 254) 4%, oklch(0.985 0.002 254)))",
  wrong: "color-mix(in oklab, oklch(0.6 0.17 25) 12%, color-mix(in oklab, oklch(0.18 0.008 254) 4%, oklch(0.985 0.002 254)))",
  blueprint: "oklch(0.34 0.16 263)",
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// The app's plate deal: 400 ms, zero bounce.
export const deal = (frame: number, start: number, fps: number) =>
  spring({ frame: frame - start, fps, config: { damping: 200 }, durationInFrames: Math.round(0.4 * fps) });

// --home-ease, for enters and state changes.
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
// Strong ease-in-out for things already on screen (the camera).
export const easeInOut = Easing.bezier(0.77, 0, 0.175, 1);
// Plate exit in the app: 140 ms ease-in.
export const easeIn = Easing.bezier(0.4, 0, 1, 1);

export const ramp = (frame: number, start: number, frames: number, easing = easeOut) =>
  interpolate(frame, [start, start + frames], [0, 1], { ...clamp, easing });

export const mix = (t: number, from: number, to: number) => from + (to - from) * t;
