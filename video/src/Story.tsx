import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Plate } from "@tebak-plat/plate";
import { condensed, inter } from "./fonts";
import { cameraFor, GameScreen, PLATE_CENTER_Y, SCREEN } from "./GameScreen";
import { color, deal, easeIn, mix, ramp } from "./motion";
import { T } from "./timeline";

const W = 1080;
const H = 1920;
const screenTop = (H - SCREEN.height * SCREEN.scale) / 2;
const plateY = screenTop + PLATE_CENTER_Y * SCREEN.scale;
// Close-up: the plate fills ~940 px and sits at FOCUS_Y.
const ZOOM = 1.45;
const FOCUS_Y = 1000;
const plateWidth = (SCREEN.width - 48) * SCREEN.scale * ZOOM;
const plateHeight = plateWidth * 135 / 430;

function Camera() {
  const frame = useCurrentFrame();
  const c = cameraFor(frame);
  return (
    <AbsoluteFill style={{
      transformOrigin: `${W / 2}px ${plateY}px`,
      translate: `0px ${c * (FOCUS_Y - plateY)}px`,
      scale: String(1 + c * (ZOOM - 1)),
    }}>
      <div style={{
        position: "absolute", top: screenTop, left: (W - SCREEN.width * SCREEN.scale) / 2,
        width: SCREEN.width, height: SCREEN.height, transformOrigin: "0 0", scale: String(SCREEN.scale),
      }}>
        <GameScreen />
      </div>
    </AbsoluteFill>
  );
}

function Caption({ text, from, to, size = 112 }: { text: string; from: number; to: number; size?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = deal(frame, from, fps);
  const exit = ramp(frame, to - 5, 5, easeIn);
  if (frame < from || frame >= to) return null;
  return (
    <div style={{
      position: "absolute", left: 80, right: 80, bottom: H - (FOCUS_Y - plateHeight / 2) + 72,
      fontFamily: condensed, fontSize: size, lineHeight: 0.95, textTransform: "uppercase", letterSpacing: "0.01em",
      color: color.ink, textAlign: "center", textWrap: "balance",
      opacity: enter * (1 - exit), translate: `0px ${mix(enter, 24, 0) - exit * 12}px`,
    }}>{text}</div>
  );
}

const below = FOCUS_Y + plateHeight / 2 + 64;

function Dimension() {
  const frame = useCurrentFrame();
  const show = ramp(frame, T.geometry + 8, 8) - ramp(frame, T.spring - 4, 6);
  if (show <= 0) return null;
  const left = (W - plateWidth) / 2;
  return (
    <div style={{ position: "absolute", top: below, left, width: plateWidth, opacity: show, color: color.blueprint, fontFamily: inter }}>
      <div style={{ position: "relative", height: 24, scale: `${mix(show, 0.9, 1)} 1` }}>
        <div style={{ position: "absolute", top: 11, left: 0, right: 0, height: 2, background: "currentColor" }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 2, height: 24, background: "currentColor" }} />
        <div style={{ position: "absolute", top: 0, right: 0, width: 2, height: 24, background: "currentColor" }} />
      </div>
      <div style={{ textAlign: "center", fontSize: 44, marginTop: 16, fontVariantNumeric: "tabular-nums" }}>430 mm</div>
    </div>
  );
}

// The deal spring, plotted as it plays on the plate above.
function SpringGraph() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = T.spring + 8;
  const show = ramp(frame, T.spring + 2, 6) - ramp(frame, T.sound - 4, 6);
  if (show <= 0) return null;
  const w = 760;
  const h = 220;
  const frames = Math.round(0.4 * fps);
  const samples = Array.from({ length: frames * 4 + 1 }, (_, i) => i / 4);
  const point = (f: number) => [f / frames * w, h - deal(f, 0, fps) * h] as const;
  const path = samples.map((f, i) => `${i ? "L" : "M"}${point(f).join(" ")}`).join("");
  const progress = Math.max(0, Math.min(frames, frame - start));
  const [dx, dy] = point(progress);
  return (
    <div style={{ position: "absolute", top: below, left: (W - w) / 2, width: w, opacity: show, fontFamily: inter, color: color.muted }}>
      <svg width={w} height={h + 4} viewBox={`0 -2 ${w} ${h + 4}`} style={{ overflow: "visible" }}>
        <line x1={0} y1={0} x2={w} y2={0} stroke={color.line} strokeWidth={2} strokeDasharray="6 8" />
        <line x1={0} y1={h} x2={w} y2={h} stroke={color.line} strokeWidth={2} />
        <path d={path} fill="none" stroke={color.line} strokeWidth={4} />
        <path d={path} fill="none" stroke={color.ink} strokeWidth={6} strokeLinecap="round"
          pathLength={1} strokeDasharray={`${progress / frames} 1`} />
        <circle cx={dx} cy={dy} r={14} fill={color.ink} />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 36, marginTop: 20 }}>
        <span>0 ms</span><span>400 ms</span>
      </div>
    </div>
  );
}

const cues = [
  { name: "success", at: T.sound + 6 },
  { name: "streak", at: T.sound + 16 },
  { name: "error", at: T.sound + 26 },
];

function SoundChips() {
  const frame = useCurrentFrame();
  const show = ramp(frame, T.sound + 2, 6) - ramp(frame, T.outro, 4, easeIn);
  if (show <= 0) return null;
  return (
    <div style={{ position: "absolute", top: below + 20, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 20,
      opacity: show, fontFamily: inter, fontSize: 44 }}>
      {cues.map(({ name, at }) => {
        const on = ramp(frame, at, 3) - ramp(frame, at + 9, 5);
        return (
          <span key={name} style={{
            padding: "18px 36px", borderRadius: 999, background: on > 0.5 ? color.ink : color.track,
            color: on > 0.5 ? color.bg : color.ink, scale: String(1 - 0.03 * (ramp(frame, at - 3, 3) - ramp(frame, at, 4))),
          }}>{name}</span>
        );
      })}
    </div>
  );
}

// Plate, name and link, centred as one group.
const OUTRO_TOP = 600;

function Outro() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const plate = deal(frame, 6, fps);
  const line = deal(frame, 14, fps);
  const link = deal(frame, 20, fps);
  return (
    <AbsoluteFill style={{ fontFamily: inter, color: color.ink }}>
      <div style={{
        position: "absolute", top: OUTRO_TOP, left: (W - plateWidth) / 2, width: plateWidth,
        opacity: plate, scale: String(mix(plate, 0.96, 1)), translate: `0px ${mix(plate, 12, 0)}px`,
      }}>
        <Plate text="TEBAK PLAT" validity="11 · 26" tilt={false} />
      </div>
      <div style={{ position: "absolute", top: OUTRO_TOP + plateHeight + 96, left: 80, right: 80, textAlign: "center" }}>
        <div style={{ fontSize: 48, color: color.muted, opacity: line, translate: `0px ${mix(line, 12, 0)}px` }}>
          Designed and built by
        </div>
        <div style={{ fontSize: 64, fontWeight: 600, marginTop: 4, letterSpacing: "-0.01em", opacity: line, translate: `0px ${mix(line, 12, 0)}px` }}>
          Evan Yudistira
        </div>
        <div style={{
          display: "inline-block", marginTop: 56, padding: "24px 44px", borderRadius: 999, background: color.ink, color: color.bg,
          fontSize: 44, fontWeight: 500, opacity: link, translate: `0px ${mix(link, 12, 0)}px`,
        }}>
          tebak-plat.evanyudis.com
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Sfx({ at, name, volume = 0.6 }: { at: number; name: string; volume?: number }) {
  return (
    <Sequence from={at} durationInFrames={45} layout="none">
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} />
    </Sequence>
  );
}

export function Story() {
  return (
    <AbsoluteFill style={{ background: color.bg }}>
      <Sequence durationInFrames={T.outro + 6} name="Game one-take">
        <Camera />
        <Caption text="Where's this plate from?" from={T.hookIn + 4} to={T.zoomOut + 6} size={128} />
        <Caption text="Drawn on the real 430 × 135 mm plate" from={T.geometry} to={T.spring} />
        <Caption text="Dealt on a 400 ms, zero-bounce spring" from={T.spring} to={T.sound} />
        <Caption text="A sound for every answer" from={T.sound} to={T.outro} />
        <Dimension />
        <SpringGraph />
        <SoundChips />
      </Sequence>
      <Sequence from={T.outro} name="Outro">
        <Outro />
      </Sequence>

      {T.swaps.map((at) => <Sfx key={at} at={at} name="press" volume={0.3} />)}
      <Sfx at={T.zoomOut} name="swipe" volume={0.35} />
      <Sfx at={T.tap1} name="success" />
      <Sfx at={T.tapNext} name="forward" />
      <Sfx at={T.tap2} name="error" />
      <Sfx at={T.spring + 8} name="forward" volume={0.4} />
      {cues.map(({ name, at }) => <Sfx key={name} at={at} name={name} />)}
      <Sfx at={T.outro + 6} name="complete" />
    </AbsoluteFill>
  );
}
