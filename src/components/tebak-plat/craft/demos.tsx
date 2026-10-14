"use client";
import { Check } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { PlateDeal } from "./plate-deal";
import { PlateReveal } from "./plate-reveal";
import { StreakCounter } from "./streak-counter";
import { ModeSwitch } from "./mode-switch";
import { ResultSummary } from "./result-summary";
import { Plate } from "../plate";
import { plateExamples } from "../plate-examples";
export function CraftDemo({ kind, source }: { kind: string; source: string }) {
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<"daerah" | "negara">("daerah");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [plateExample, setPlateExample] = useState("private");
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setError("");
    } catch {
      setError("Select the code below to copy it manually.");
    }
  }
  return (
    <div className="tp-craft-demo">
      <div className="tp-craft-stage">
        {kind === "plate" && (
          <div style={{ width: "100%", maxWidth: 430 }}>
            <Plate
              text={plateExample === "FR" ? "HA-459-ZD" : plateExample === "GB" ? "AB24 ZOD" : plateExample === "PL" ? "W1 2345" : plateExample === "RO" ? "B 012345" : plateExample === "BG" ? "CA 11234 AB" : "B 1459 ZOD"}
              model={plateExample === "legacy" ? "legacy" : "private"}
              world={plateExamples.find((entry) => entry.id === plateExample)}
            />
          </div>
        )}
        {kind === "deal" && (
          <div style={{ width: "100%", maxWidth: 340, height: 122 }}>
            <PlateDeal dealKey={String(step)}>
              <Plate text={`L ${1234 + step} AB`} />
            </PlateDeal>
          </div>
        )}
        {kind === "reveal" && (
          <div style={{ width: "100%", maxWidth: 340, height: 122 }}>
            <PlateReveal
              front={<Plate text="L 1234 AB" />}
              back={
                <div className="tp-answer-card">
                  <span className="tp-answer-status" data-correct>
                    <Check size={16} aria-hidden /> Kamu benar
                  </span>
                  <strong>Surabaya</strong>
                  <span>Kode L · Jawa Timur</span>
                </div>
              }
              revealed={revealed}
            />
          </div>
        )}
        {kind === "streak" && (
          <div style={{ fontSize: 32 }}>
            <StreakCounter value={step} />
          </div>
        )}
        {kind === "mode" && (
          <div style={{ width: "100%", maxWidth: 300 }}>
            <ModeSwitch
              options={[
                { value: "daerah", label: "Tebak daerah" },
                { value: "negara", label: "Tebak negara" },
              ]}
              value={mode}
              onChange={setMode}
              label="Mode demo"
            />
          </div>
        )}
        {kind === "result" && (
          <div
            key={step}
            style={
              {
                width: "100%",
                maxWidth: 390,
                "--tp-stage": "var(--home-bg)",
              } as CSSProperties
            }
          >
            <ResultSummary
              results={[
                true,
                true,
                false,
                true,
                true,
                true,
                false,
                true,
                true,
                true,
              ]}
              context="Indonesia · Harian 13 Okt"
              stats={[
                { label: "Streak terbaik", value: 3 },
                { label: "Rekor streak", value: 6 },
              ]}
            />
          </div>
        )}
      </div>
      <div className="tp-craft-controls">
        {kind === "plate" && (
          <label className="tp-plate-demo-select">
            Plate model
            <select value={plateExample} onChange={(event) => setPlateExample(event.target.value)}>
              <option value="private">Indonesia · current white</option>
              <option value="legacy">Indonesia · old black</option>
              <option value="FR">France · SIV</option>
              <option value="GB">Great Britain · rear</option>
              <option value="PL">Poland · temporary</option>
              <option value="RO">Romania · provisional</option>
              <option value="BG">Bulgaria · repeater</option>
            </select>
          </label>
        )}
        {kind !== "mode" && kind !== "plate" && (
          <button
            className="tp-secondary"
            onClick={() =>
              kind === "reveal" ? setRevealed((v) => !v) : setStep((v) => v + 1)
            }
          >
            {kind === "deal"
              ? "Deal another plate"
              : kind === "reveal"
                ? "Flip plate"
                : kind === "streak"
                  ? "Add to streak"
                  : "Replay summary"}
          </button>
        )}
        {kind === "streak" && (
          <button className="tp-text-button" onClick={() => setStep(0)}>
            Break streak
          </button>
        )}
        <button className="tp-secondary" onClick={copy}>
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <p role="status">{error}</p>
      <details>
        <summary>View code</summary>
        <pre>
          <code>{source}</code>
        </pre>
      </details>
    </div>
  );
}
