"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { PlateDeal } from "./plate-deal";
import { PlateReveal } from "./plate-reveal";
import { StreakCounter } from "./streak-counter";
import { ModeSwitch } from "./mode-switch";
import { ResultReceipt } from "./result-receipt";
import { Plate } from "../plate";
import { receiptFont } from "../font";
export function CraftDemo({ kind, source }: { kind: string; source: string }) {
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<"daerah" | "negara">("daerah");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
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
                <div className={`tp-answer-paper ${receiptFont.className}`}>
                  <span className="tp-paper-status">
                    <Check size={16} aria-hidden /> Benar
                  </span>
                  <strong>SURABAYA</strong>
                  <span>JAWA TIMUR</span>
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
            className={receiptFont.className}
            style={{ width: "100%" }}
          >
            <ResultReceipt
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
              subtitle="13 Okt"
            />
          </div>
        )}
      </div>
      <div className="tp-craft-controls">
        {kind !== "mode" && (
          <button
            className="tp-outline"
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
                  : "Replay receipt"}
          </button>
        )}
        {kind === "streak" && (
          <button className="tp-text-button" onClick={() => setStep(0)}>
            Break streak
          </button>
        )}
        <button className="tp-outline" onClick={copy}>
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
