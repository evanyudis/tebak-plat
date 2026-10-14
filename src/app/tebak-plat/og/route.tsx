import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dateLabel, parseResults, stats } from "@/components/tebak-plat/game";

/** Stateless image rendering only: no player data is stored. */
export async function GET(request: Request) {
  const fontName = "src/fonts/tebak-plat/DotGothic16-latin.ttf";
  let fontData: Buffer;
  try {
    fontData = await readFile(path.join(process.cwd(), fontName));
  } catch {
    fontData = await readFile(path.join(process.cwd(), "..", fontName));
  }
  const p = new URL(request.url).searchParams;
  const results = parseResults(p.get("r") ?? undefined);
  const value = results ? stats(results) : null;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#f9fafb",
        color: "#2b2b2b",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          width: 390,
          padding: "32px 30px 36px",
          background: "#f8f7f1",
          boxShadow: "0 8px 24px rgba(0,0,0,.16)",
          flexDirection: "column",
          alignItems: "center",
          position: "relative",
          fontFamily: "DotGothic16",
        }}
      >
        <div style={{ display: "flex", fontSize: 24 }}>TEBAK PLAT</div>
        <div style={{ display: "flex", fontSize: 16, marginTop: 8 }}>
          {p.get("mode") === "negara" ? "DUNIA" : "INDONESIA"} ·{" "}
          {dateLabel(p.get("d") ?? "").toUpperCase()}
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 18 }}>
          ---------------------------
        </div>
        <div style={{ display: "flex", fontSize: 56, margin: "12px 0 16px" }}>
          {value ? `${value.score} / 10` : "10 PLAT"}
        </div>
        <div style={{ display: "flex", width: 266, flexWrap: "wrap", gap: 10 }}>
          {(results ?? Array.from({ length: 10 }, () => false)).map(
            (correct, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  width: 44,
                  height: 40,
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #2b2b2b",
                  borderRadius: 4,
                  background: correct ? "#2b2b2b" : "#f8f7f1",
                  color: correct ? "#f8f7f1" : "#2b2b2b",
                  fontSize: 24,
                }}
              >
                {results ? (
                  <svg width="20" height="20" viewBox="0 0 16 16">
                    <path
                      d={correct ? "M3 8L6 11L13 4" : "M4 4L12 12M12 4L4 12"}
                      fill="none"
                      stroke={correct ? "#f8f7f1" : "#2b2b2b"}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  "?"
                )}
              </div>
            ),
          )}
        </div>
        <div
          style={{
            display: "flex",
            width: "100%",
            justifyContent: "space-between",
            marginTop: 20,
            fontSize: 18,
          }}
        >
          <span>STREAK TERBAIK</span>
          <span>{value?.best ?? "?"}</span>
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 18 }}>
          ===========================
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 15 }}>
          SAMPAI TEBAKAN BERIKUTNYA.
        </div>
        <svg
          width="390"
          height="6"
          viewBox="0 0 390 6"
          style={{ position: "absolute", bottom: -5, left: 0 }}
        >
          <path
            d={`M0 0H390${Array.from({ length: 49 }, (_, i) => `L${390 - i * 8 - 4} 6L${390 - i * 8 - 8} 0`).join("")}Z`}
            fill="#f8f7f1"
          />
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          display: "flex",
          bottom: 24,
          right: 32,
          fontSize: 16,
        }}
      >
        evanyudis.com/tebak-plat
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "DotGothic16", data: fontData, weight: 400, style: "normal" },
      ],
    },
  );
}
