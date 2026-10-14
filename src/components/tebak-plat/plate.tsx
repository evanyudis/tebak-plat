"use client";
import { useEffect, useId, useRef, type PointerEvent, type SVGProps } from "react";
import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import type { WorldPlate } from "./data/types";
import { plateDesign, type PlateModel } from "./plate-designs";
import { plateLettering } from "./plate-typography";

type PlateProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  text: string;
  world?: WorldPlate;
  model?: PlateModel;
  validity?: string;
  tilt?: boolean;
};

// Same 400 ms / zero-bounce spring as the existing plate deal.
const spring = { duration: 0.4, bounce: 0 };
const light = "oklch(1 0 0)";
const dark = "oklch(0 0 0)";
const euBlue = "oklch(0.34 0.16 263)";
const euGold = "oklch(0.87 0.17 90)";

function Lettering({ text, face, height, width, x, y, filter }: {
  text: string; face: "condensed" | "regular" | "din";
  height: number; width: number; x: number; y: number; filter?: string;
}) {
  const run = plateLettering(text, face, height, width);
  return (
    <g transform={`translate(${x - run.width * run.fit / 2} ${y}) scale(${run.fit} 1)`}>
      <g filter={filter}>
        {run.paths.map((glyph, i) => (
          <path key={i} d={glyph.d} transform={`translate(${glyph.x} 0) scale(${run.scale} ${-run.scale})`} />
        ))}
      </g>
    </g>
  );
}

export function Plate({ text, world, model = "private", validity = "10 · 29", tilt = true, style, className, ref, ...props }: PlateProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const svg = useRef<SVGSVGElement | null>(null);
  const sheen = useRef<SVGGElement>(null);
  const bounds = useRef<DOMRect | null>(null);
  const reduced = useReducedMotion();
  const pitch = useSpring(0, spring);
  const yaw = useSpring(0, spring);
  const design = plateDesign(world, model);
  const moving = tilt && !reduced;

  function paint() {
    if (!svg.current) return;
    svg.current.style.transform = moving ? `perspective(800px) rotateX(${pitch.get()}deg) rotateY(${yaw.get()}deg)` : "none";
    if (sheen.current) sheen.current.style.transform = moving ? `translateX(${yaw.get() * 12}px)` : "none";
    if (pitch.get() === 0 && yaw.get() === 0) svg.current.style.willChange = "auto";
  }
  useMotionValueEvent(pitch, "change", paint);
  useMotionValueEvent(yaw, "change", paint);
  useEffect(() => {
    if (!moving) { pitch.jump(0); yaw.jump(0); }
  }, [moving, pitch, yaw]);

  function track(event: PointerEvent<SVGSVGElement>) {
    if (!moving || event.pointerType !== "mouse" || !bounds.current) return;
    const box = bounds.current;
    let x = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
    let y = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1));
    const length = Math.max(1, Math.hypot(x, y));
    x /= length; y /= length;
    pitch.set(-y * 4); yaw.set(x * 4);
  }
  if (!design) return null;
  const h = design.height;
  const legacy = !world && model === "legacy";
  const left = design.band ? 51 : 35;
  const right = design.rightBand !== undefined ? 379 : 395;
  const center = (left + right) / 2;
  const mainY = world ? h * (design.caption ? 0.85 : 0.86) : 96;
  const emboss = `url(#${id}-emboss)`;
  const label = `Plat: ${text}. ${world
    ? `Latar ${design.face === "yellow" ? "kuning" : "putih"}, teks ${design.ink === "black" ? "hitam" : "merah"}${design.band ? `, pita biru kiri bertuliskan ${design.band}` : ""}.`
    : `Model ${legacy ? "hitam lama" : "putih"} Indonesia, tulisan ${legacy ? "putih" : "hitam"}, masa berlaku ${validity}.`}`;

  return (
    <svg {...props} ref={(node) => {
      svg.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }} className={className} width="430" height={h} viewBox={`0 0 430 ${h}`}
      role="img" aria-label={props["aria-label"] ?? label}
      data-plate-model={world?.id ?? model} data-plate-font={design.fontFamily}
      onPointerEnter={(event) => {
        if (moving && event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          bounds.current = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.willChange = "transform";
        }
        props.onPointerEnter?.(event);
      }}
      onPointerMove={(event) => { track(event); props.onPointerMove?.(event); }}
      onPointerLeave={(event) => {
        bounds.current = null;
        pitch.set(0); yaw.set(0);
        props.onPointerLeave?.(event);
      }}
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: `430 / ${h}`,
        overflow: "visible", userSelect: "none", transformOrigin: "50% 50%", ...style }}>
      <defs>
        <rect id={`${id}-blank`} x="0.75" y="0.75" width="428.5" height={h - 1.5} rx={h * 0.025} />
        <clipPath id={`${id}-clip`}><use href={`#${id}-blank`} /></clipPath>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0.25" y2="1">
          <stop stopColor={light} stopOpacity={legacy ? 0.08 : 0.34} />
          <stop offset="0.23" stopColor={light} stopOpacity="0.02" />
          <stop offset="0.52" stopColor={dark} stopOpacity="0.035" />
          <stop offset="0.78" stopColor={light} stopOpacity="0.10" />
          <stop offset="1" stopColor={dark} stopOpacity="0.11" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0.15" y1="0" x2="0.45" y2="1">
          <stop stopColor={light} stopOpacity="0.85" />
          <stop offset="0.16" stopColor={light} stopOpacity="0.28" />
          <stop offset="0.42" stopColor={dark} stopOpacity="0.12" />
          <stop offset="0.75" stopColor={dark} stopOpacity="0.43" />
          <stop offset="1" stopColor={light} stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor={light} stopOpacity="0" />
          <stop offset="0.3" stopColor={light} stopOpacity="0" />
          <stop offset="0.48" stopColor={light} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={light} stopOpacity="0.035" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-brush`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.025 0.85" numOctaves="2" seed="17" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`${id}-emboss`} x="-4%" y="-8%" width="108%" height="116%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.45" result="height" />
          <feDiffuseLighting in="height" surfaceScale="1.4" diffuseConstant="0.68" lightingColor={light} result="diffuse">
            <feDistantLight azimuth="225" elevation="52" />
          </feDiffuseLighting>
          <feComposite in="diffuse" in2="SourceGraphic" operator="arithmetic" k1="0.45" k2="0" k3="0.70" k4="0" result="body" />
          <feSpecularLighting in="height" surfaceScale="2.1" specularConstant="0.55" specularExponent="20" lightingColor={light} result="specular">
            <feDistantLight azimuth="225" elevation="48" />
          </feSpecularLighting>
          <feComposite in="specular" in2="SourceAlpha" operator="in" result="crest" />
          <feOffset in="SourceAlpha" dx="1" dy="1" result="offset" />
          <feComposite in="offset" in2="SourceAlpha" operator="out" result="lowerEdge" />
          <feFlood floodColor={dark} floodOpacity="0.65" />
          <feComposite in2="lowerEdge" operator="in" result="edge" />
          <feMerge><feMergeNode in="edge" /><feMergeNode in="body" /><feMergeNode in="crest" /></feMerge>
        </filter>
      </defs>
      <g aria-hidden="true">
        <use href={`#${id}-blank`} fill={design.face} stroke={dark} strokeOpacity="0.45" strokeWidth="0.8" />
        <use href={`#${id}-blank`} fill={`url(#${id}-face)`} />
        <g clipPath={`url(#${id}-clip)`}>
          <rect width="430" height={h} fill={design.face} filter={`url(#${id}-brush)`} opacity={legacy ? 0.025 : 0.042} />
          {design.band && <>
            <rect x="3" y="3" width="38" height={h - 6} fill={euBlue} />
            {design.eu && Array.from({ length: 12 }, (_, i) => {
              const angle = (i * 30 - 90) * Math.PI / 180;
              return <path key={i} fill={euGold} transform={`translate(${22 + Math.cos(angle) * 10} ${h * 0.3 + Math.sin(angle) * 10})`}
                d="M0-2.2 .52-.7 2.1-.68 .84.3 1.3 1.8 0 .88-1.3 1.8-.84.3-2.1-.68-.52-.7Z" />;
            })}
            <g fill={light}><Lettering text={design.band} face="din" height={design.band.length > 2 ? 11 : 14} width={28} x={22} y={h * 0.78} /></g>
          </>}
          {design.rightBand !== undefined && <>
            <rect x="391" y="3" width="36" height={h - 6} fill={euBlue} />
            <g fill={light}><Lettering text={design.rightBand} face="din" height={13} width={26} x={409} y={h * 0.78} /></g>
          </>}
          {design.stripes && <g fill="oklch(0.47 0.18 25)" opacity="0.8">
            <rect x="44" y="4" width="379" height="1.7" /><rect x="44" y={h - 6} width="379" height="1.7" />
          </g>}
          <g ref={sheen} style={{ pointerEvents: "none" }}>
            <rect x="-80" width="590" height={h} fill={`url(#${id}-sheen)`} />
          </g>
        </g>
        <rect x="10" y={h * 0.032} width="410" height={h * 0.936} rx={h * 0.02}
          fill="none" stroke={`url(#${id}-rim)`} strokeWidth="3.8" />
        <rect x="12.6" y={h * 0.032 + 2.6} width="404.8" height={h * 0.936 - 5.2} rx={h * 0.012}
          fill="none" stroke={design.outline ?? (legacy ? light : dark)} strokeOpacity={design.outline ? 0.9 : 0.28} strokeWidth={design.outline ? 1.6 : 0.65} />
        {!world && [83, 347].map((x) => <g key={x}>
          <ellipse cx={x} cy="17.2" rx="3.4" ry="3.1" fill={dark} opacity="0.48" />
          <path d={`M${x - 3.3} 17.5a3.3 3.3 0 0 0 6.6 0`} fill="none" stroke={light} strokeOpacity="0.78" strokeWidth="0.8" />
        </g>)}
        <g fill={design.ink}>
          <Lettering text={text} face={design.glyphs} height={design.capHeight} width={right - left} x={center} y={mainY} filter={emboss} />
          {!world && <Lettering text={validity} face="regular" height={17} width={90} x={215} y={121} filter={emboss} />}
          {design.caption && <Lettering text={design.caption} face="din" height={8.5} width={240} x={center} y={h * 0.18} />}
        </g>
      </g>
    </svg>
  );
}
