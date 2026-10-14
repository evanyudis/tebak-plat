import { useId } from "react";
import type { WorldPlate } from "./data/types";

/** Stamped metal construction, with each country's existing verified format. */
export function Plate({ text, world }: { text: string; world?: WorldPlate }) {
  const id = useId().replace(/:/g, "");
  const height = world ? 430 / world.ratio : 144;
  const ink = world?.ink ?? "#171c1b";
  const yellow = world?.background === "yellow";
  return (
    <svg className="tp-world-plate" viewBox={`0 0 430 ${height}`} role="img"
      aria-label={`Plat: ${text}. ${world ? `Latar ${yellow ? "kuning" : "putih"}, teks ${world.ink === "black" ? "hitam" : "merah"}${world.band ? `, pita biru kiri bertuliskan ${world.band}` : ""}.` : "Model putih Indonesia, tulisan hitam, masa berlaku 10 · 29."}`}>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor={yellow ? "#fff17d" : "#f4f5ef"} />
          <stop offset="0.42" stopColor={yellow ? "#f7d833" : "#e4e8e2"} />
          <stop offset="0.7" stopColor={yellow ? "#fce253" : "#f4f5ee"} />
          <stop offset="1" stopColor={yellow ? "#e5c52f" : "#d5dcd5"} />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#d2d6d0" /><stop offset="0.5" stopColor="#8b938d" /><stop offset="1" stopColor="#e9ece6" />
        </linearGradient>
        <filter id={`${id}-emboss`} x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="0.35" floodColor="#ffffff" floodOpacity="0.9" />
          <feDropShadow dx="0" dy="-0.6" stdDeviation="0.35" floodColor="#39403b" floodOpacity="0.35" />
        </filter>
      </defs>
      <rect x="1.5" y="1.5" width="427" height={height - 3} rx="8" fill={`url(#${id}-rim)`} stroke="#6d756e" strokeWidth="1" />
      <rect x="5" y="5" width="420" height={height - 10} rx="5" fill={`url(#${id}-metal)`} stroke="#fafbf6" strokeWidth="1.5" />
      <rect x="8.5" y="8.5" width="413" height={height - 17} rx="3" fill="none" stroke={yellow ? "#c4ab2d" : "#aeb7ae"} strokeWidth="0.8" />
      {world?.band && (
        <>
          <path
            d={`M9 2H42V${height - 2}H9Q2 ${height - 2} 2 ${height - 9}V9Q2 2 9 2`}
            fill="#003399"
          />
          {world.id !== "NO" && (
            <g fill="#ffcc00">
              {Array.from({ length: 12 }, (_, i) => {
                const angle = ((i * 30 - 90) * Math.PI) / 180;
                return (
                  <circle
                    key={i}
                    cx={22 + Math.cos(angle) * 9}
                    cy={height * 0.29 + Math.sin(angle) * 9}
                    r="1.6"
                  />
                );
              })}
            </g>
          )}
          <text
            x="22"
            y={height * 0.77}
            textAnchor="middle"
            fill="white"
            fontSize={world.band.length > 2 ? 12 : 16}
            fontFamily="Arial, sans-serif"
          >
            {world.band}
          </text>
        </>
      )}
      {world?.rightBand !== undefined && (
        <>
          <rect
            x="390"
            y="2"
            width="38"
            height={height - 4}
            rx="4"
            fill="#003399"
          />
          <text
            x="409"
            y={height * 0.75}
            textAnchor="middle"
            fill="white"
            fontSize="16"
          >
            {world.rightBand}
          </text>
        </>
      )}
      <text
        x={world?.band ? (world.rightBand !== undefined ? 216 : 232) : 215}
        y={world ? height * 0.77 : 94}
        textAnchor="middle"
        fill={ink}
        stroke={ink}
        strokeWidth="0.35"
        paintOrder="stroke"
        fontSize={world ? height * 0.66 : 88}
        fontWeight="700"
        fontFamily="'Arial Narrow', 'Liberation Sans Narrow', Impact, sans-serif"
        textLength={world ? (world.band ? (world.rightBand !== undefined ? 322 : 355) : 370) : 375}
        lengthAdjust="spacingAndGlyphs"
        letterSpacing="2"
        filter={`url(#${id}-emboss)`}
      >
        {text}
      </text>
      {!world && <text x="215" y="124" textAnchor="middle" fill={ink}
        fontFamily="Arial, sans-serif" fontSize="21" fontWeight="800" letterSpacing="3">10 · 29</text>}
      {[world?.band ? 68 : 79, world?.rightBand !== undefined ? 363 : 351].map((x) => (
        <g key={x} aria-hidden="true">
          <circle cx={x} cy={world ? 12 : 19} r="4.2" fill="#999d99" stroke="#f7f8f5" strokeWidth="1" />
          <circle cx={x} cy={world ? 12 : 19} r="2.9" fill="#525955" />
          <path d={`M${x - 1.7} ${world ? 10.5 : 17.5}l3.4 3`} stroke="#bcc1bd" strokeWidth="0.9" />
        </g>
      ))}
    </svg>
  );
}
