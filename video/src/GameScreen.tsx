import { ArrowRight, ArrowUpRight, Check, Sun, Volume2, X } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Plate } from "@tebak-plat/plate";
import { worldPlates } from "@tebak-plat/data/world-plates";
import { inter } from "./fonts";
import { color, deal, easeIn, easeInOut, mix, ramp } from "./motion";
import { pressFrames, T } from "./timeline";

// Layout in CSS px of a 390 px wide phone screen, drawn at SCALE.
export const SCREEN = { width: 390, height: 700, scale: 1.9 };
const PAD = 16;
const STAGE = { top: 116, height: 176 };
const PROMPT_TOP = 308;
const OPTIONS_TOP = 384;
const ROW = 56;
const CTA_TOP = 624;
export const PLATE_CENTER_Y = STAGE.top + STAGE.height / 2;

type Round = {
  plate: string;
  answer: string;
  code: string;
  options: string[];
  pick: number;
  tap: number;
};

// Seed "demo", rounds 1 and 2, exactly as the live game deals them.
const rounds: Round[] = [
  { plate: "D 2357 TT", answer: "Bandung raya", code: "D", options: ["Bandung raya", "Madura", "Banyumas dan sekitarnya", "Gresik & Sidoarjo"], pick: 0, tap: T.tap1 },
  { plate: "AA 8338 WU", answer: "Kedu", code: "AA", options: ["Kedu", "Priangan timur", "Surabaya", "Pekalongan dan sekitarnya"], pick: 1, tap: T.tap2 },
];

const hookPlates: { text: string; world?: string }[] = [
  { text: "KT 4120 RB" },
  { text: "AB 1806 KJ" },
  { text: "LB07 VXD", world: "GB" },
  { text: "DK 7731 FA" },
];

const pressScale = (frame: number, release: number) =>
  1 - 0.03 * (ramp(frame, release - pressFrames, 3) - ramp(frame, release, 4));

export const chromeFade = (frame: number) =>
  ramp(frame, T.zoomOut + 6, 16) - ramp(frame, T.zoomIn, 12);

function Abs({ top, left = PAD, width = SCREEN.width - PAD * 2, height, style, children }: {
  top: number; left?: number; width?: number; height?: number; style?: CSSProperties; children?: ReactNode;
}) {
  return <div style={{ position: "absolute", top, left, width, height, ...style }}>{children}</div>;
}

function Tap({ x, y, release }: { x: number; y: number; release: number }) {
  const frame = useCurrentFrame();
  const show = ramp(frame, release - pressFrames - 3, 4) - ramp(frame, release + 2, 6);
  if (show <= 0) return null;
  return (
    <div style={{
      position: "absolute", left: x - 22, top: y - 22, width: 44, height: 44, borderRadius: 999,
      background: color.faint, boxShadow: `0 0 0 2px ${color.bg}`, opacity: show * 0.45, scale: String(mix(show, 0.8, 1)),
    }} />
  );
}

function StagePlate() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const passed = T.swaps.filter((at) => frame >= at).length;
  const redeal = T.spring + 8;

  // Hook plates hard-cut on the beat; after that every plate leaves with the
  // app's 140 ms ease-in exit before the next one deals in.
  let text = rounds[0].plate;
  let world;
  let enter = deal(frame, T.hookIn, fps);
  let exit = 0;
  if (passed < hookPlates.length) {
    text = hookPlates[passed].text;
    world = worldPlates.find((p) => p.id === hookPlates[passed].world);
  } else if (frame < T.tapNext + 5) {
    exit = ramp(frame, T.tapNext, 4, easeIn);
  } else if (frame < redeal) {
    text = rounds[1].plate;
    enter = deal(frame, T.tapNext + 5, fps);
    exit = ramp(frame, T.spring + 2, 4, easeIn);
  } else {
    text = rounds[1].plate;
    enter = deal(frame, redeal, fps);
    exit = ramp(frame, T.outro, 4, easeIn);
  }

  return (
    <div style={{
      position: "absolute", inset: 8, display: "grid", placeItems: "center",
      opacity: enter * (1 - exit), scale: String(mix(enter, 0.96, 1) * mix(exit, 1, 0.96)),
      translate: `0px ${mix(enter, 12, 0)}px`,
    }}>
      <div style={{ width: "100%" }}>
        <Plate text={text} world={world} tilt={false} />
      </div>
      {!world && <BlueprintOverlay text={text} />}
    </div>
  );
}

// The app's own ?debug=1 layer, faded in over the same plate.
function BlueprintOverlay({ text }: { text: string }) {
  const frame = useCurrentFrame();
  const show = ramp(frame, T.geometry + 4, 8) - ramp(frame, T.spring - 4, 6);
  if (show <= 0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: show }}>
      <div style={{ width: "100%" }}><Plate text={text} tilt={false} debug /></div>
    </div>
  );
}

function Option({ name, index, round, answered }: { name: string; index: number; round: Round; answered: number }) {
  const frame = useCurrentFrame();
  const correct = name === round.answer;
  const picked = index === round.pick;
  const status = correct ? "correct" : picked ? "wrong" : "idle";
  const surface = status === "correct" ? color.correct : status === "wrong" ? color.wrong : "transparent";
  return (
    <div style={{
      position: "relative", height: ROW, display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: `0 ${PAD}px`, fontSize: 17, color: color.ink,
      scale: picked ? String(pressScale(frame, round.tap)) : "1",
    }}>
      <div style={{ position: "absolute", inset: 0, background: surface, opacity: answered }} />
      {index > 0 && <div style={{ position: "absolute", top: 0, left: PAD, right: PAD, height: 1, background: color.line, opacity: 0.6 }} />}
      <span style={{ position: "relative", opacity: mix(answered, 1, status === "idle" ? 0.55 : 1) }}>{name}</span>
      <span style={{ position: "relative", fontSize: 13, color: color.muted, opacity: 1 - Math.min(1, answered * 3) }}>{index + 1}</span>
      {status !== "idle" && (
        <span style={{
          position: "absolute", right: PAD, display: "inline-flex", alignItems: "center", gap: 4, fontSize: 15,
          opacity: answered, translate: `${mix(answered, 4, 0)}px 0px`,
        }}>
          {status === "correct" ? <Check size={16} strokeWidth={2} /> : <X size={16} strokeWidth={2} />}
          {status === "correct" ? "Benar" : "Pilihanmu"}
        </span>
      )}
    </div>
  );
}

function Prompt({ round }: { round: Round }) {
  const frame = useCurrentFrame();
  const leave = ramp(frame, round.tap, 3, easeIn);
  const answered = ramp(frame, round.tap + 2, 6);
  const won = round.pick === round.options.indexOf(round.answer);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-end", paddingBottom: 12,
        opacity: 1 - leave, translate: `0px ${mix(leave, 0, -6)}px` }}>
        <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.01em" }}>Plat ini dari mana?</span>
      </div>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        paddingBottom: 10, opacity: answered, translate: `0px ${mix(answered, 6, 0)}px` }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 600 }}>{round.answer}</div>
          <div style={{ fontSize: 15, color: color.muted }}>{won ? "Betul" : "Jawaban benar"} · Kode {round.code}</div>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 15, paddingBottom: 6 }}>
          Sumber <ArrowUpRight size={16} strokeWidth={2} />
        </span>
      </div>
    </>
  );
}

function Counter({ value, changedAt }: { value: number; changedAt: number }) {
  const frame = useCurrentFrame();
  const t = ramp(frame, changedAt, 5);
  return <span style={{ display: "inline-block", opacity: mix(t, 0.4, 1), translate: `0px ${mix(t, 4, 0)}px` }}>{value}</span>;
}

export function GameScreen() {
  const frame = useCurrentFrame();
  const r = frame >= T.tapNext + 5 ? 1 : 0;
  const round = rounds[r];
  const answered = ramp(frame, round.tap, 5);
  const isAnswered = frame >= round.tap;
  const chrome = chromeFade(frame);

  const score = frame >= T.tap1 ? 1 : 0;
  const streak = frame >= T.tap2 ? 0 : frame >= T.tap1 ? 1 : 0;
  const streakAt = frame >= T.tap2 ? T.tap2 : T.tap1;
  const ctaOn = isAnswered;
  const ctaPress = r === 0 ? pressScale(frame, T.tapNext) : 1;
  const tapRow = (row: number) => OPTIONS_TOP + row * ROW + ROW / 2;

  return (
    <div style={{
      position: "relative", width: SCREEN.width, height: SCREEN.height, fontFamily: inter, color: color.ink,
      fontVariantNumeric: "tabular-nums", lineHeight: 1.4, WebkitFontSmoothing: "antialiased",
    }}>
      <div style={{ opacity: chrome }}>
        <Abs top={8} height={44} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 20, fontWeight: 600 }}>Tebak Plat</span>
            <Sun size={18} strokeWidth={1.75} />
            <Volume2 size={18} strokeWidth={1.75} />
          </div>
          <span style={{ height: 44, padding: "0 16px", borderRadius: 999, background: color.track, display: "grid", placeItems: "center", fontSize: 15 }}>Cek plat</span>
        </Abs>

        <Abs top={68} height={40} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", gap: 4, paddingTop: 4 }}>
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} style={{ width: 21, height: 3, borderRadius: 2,
                  background: i < r ? color.ink : i === r ? color.progressCurrent : color.track }} />
              ))}
            </div>
            <div style={{ fontSize: 13, color: color.muted, marginTop: 8 }}><Counter value={score} changedAt={T.tap1} /> benar</div>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 15, color: color.muted }}>
            Streak <span style={{ fontSize: 24, color: color.ink }}><Counter value={streak} changedAt={streakAt} /></span>
          </div>
        </Abs>
      </div>

      <Abs top={STAGE.top} height={STAGE.height}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: color.stage, opacity: chrome }} />
        <StagePlate />
      </Abs>

      <div style={{ opacity: chrome }}>
        <Abs top={PROMPT_TOP} height={64}><Prompt round={round} /></Abs>

        <Abs top={OPTIONS_TOP} height={ROW * 4} style={{ borderRadius: 16, background: color.track, overflow: "hidden" }}>
          {round.options.map((name, i) => <Option key={name} name={name} index={i} round={round} answered={answered} />)}
        </Abs>

        <Abs top={CTA_TOP} height={52} style={{
          borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 17, fontWeight: 500,
          background: ctaOn ? color.ink : color.track, color: ctaOn ? color.bg : color.faint, scale: String(ctaPress),
        }}>
          Lanjut <ArrowRight size={18} strokeWidth={2} />
        </Abs>

        <Tap x={PAD + 90} y={tapRow(rounds[0].pick)} release={T.tap1} />
        <Tap x={SCREEN.width / 2 + 20} y={CTA_TOP + 26} release={T.tapNext} />
        <Tap x={PAD + 100} y={tapRow(rounds[1].pick)} release={T.tap2} />
      </div>
    </div>
  );
}

export const cameraFor = (frame: number) => {
  const out = ramp(frame, T.zoomOut, T.zoomFrames, easeInOut);
  const back = ramp(frame, T.zoomIn, T.zoomFrames, easeInOut);
  return interpolate(out - back, [0, 1], [1, 0]);
};
