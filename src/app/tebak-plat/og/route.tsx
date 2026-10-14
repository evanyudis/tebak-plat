import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dateLabel, parseResults, stats } from "@/components/tebak-plat/game";

const ink = "#0f1215";
const muted = "#484e55";
const line = "#dde2e8";
const background = "#f9fafb";
const card = "#eef0f3";

async function font(weight: 400 | 600) {
  const name = `src/fonts/tebak-plat/Inter-latin-${weight}.ttf`;
  try {
    return await readFile(path.join(process.cwd(), name));
  } catch {
    return await readFile(path.join(process.cwd(), "..", name));
  }
}

/** Stateless image rendering only: no player data is stored. */
export async function GET(request: Request) {
  const [regular, semibold] = await Promise.all([font(400), font(600)]);
  const p = new URL(request.url).searchParams;
  const results = parseResults(p.get("r") ?? undefined);
  const value = results ? stats(results) : null;
  const day = p.get("d") ?? "";
  const context = `${p.get("mode") === "negara" ? "Dunia" : "Indonesia"} · ${
    day && dateLabel(day) !== "Main bebas"
      ? `Harian ${dateLabel(day)}`
      : "Main bebas"
  }`;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background,
        color: ink,
        fontFamily: "Inter",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 640,
          padding: "44px 48px 40px",
          background: card,
          borderRadius: 40,
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: muted }}>
          Tebak Plat · {context}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            marginTop: 12,
            fontWeight: 600,
          }}
        >
          <span style={{ fontSize: 168, lineHeight: 1, letterSpacing: -8 }}>
            {value ? value.score : "10"}
          </span>
          <span
            style={{
              fontSize: 56,
              color: muted,
              marginLeft: 12,
              letterSpacing: -1,
            }}
          >
            {value ? "/10" : "plat"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
          {(results ?? Array.from({ length: 10 }, () => null)).map(
            (correct, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  alignItems: "center",
                  justifyContent: "center",
                  background: correct ? ink : "transparent",
                  border: correct ? "none" : `2px solid ${line}`,
                  color: muted,
                  fontSize: 24,
                }}
              >
                {correct === null ? (
                  "?"
                ) : (
                  <svg width="22" height="22" viewBox="0 0 16 16">
                    <path
                      d={correct ? "M3 8.5L6.5 12L13 4.5" : "M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"}
                      fill="none"
                      stroke={correct ? background : muted}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            ),
          )}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 32,
            paddingTop: 20,
            borderTop: `2px solid ${line}`,
            fontSize: 26,
          }}
        >
          <span style={{ color: muted }}>
            {value ? "Streak terbaik" : "Bisa tebak asalnya?"}
          </span>
          {value && <span style={{ fontWeight: 600 }}>{value.best}</span>}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          display: "flex",
          bottom: 28,
          right: 36,
          fontSize: 20,
          color: muted,
        }}
      >
        evanyudis.com/tebak-plat
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
