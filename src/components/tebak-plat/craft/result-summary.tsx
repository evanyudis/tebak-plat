import { Check, X } from "lucide-react";
import type { CSSProperties, Ref } from "react";

/** Critically damped spring (response 0.4 s), sampled for CSS `linear()`. */
const SPRING =
  "linear(0, 0.0432, 0.1402, 0.2575, 0.3764, 0.4867, 0.584, 0.667, 0.7361, 0.7925, 0.838, 0.8743, 0.9029, 0.9254, 0.9428, 0.9564, 0.9668, 0.9748, 0.9809, 0.9856, 0.9892, 0.9918, 0.9939, 0.9954, 1)";

function verdict(score: number, total: number) {
  if (score === total) return "Sempurna! Semua plat kamu kenali.";
  if (score >= total * 0.8) return "Jago banget, dikit lagi sempurna.";
  if (score >= total * 0.6) return "Lumayan! Udah hafal banyak.";
  if (score >= total * 0.4) return "Setengah jalan. Gas sekali lagi?";
  if (score > 0) return "Masih pemanasan. Coba lagi, yuk.";
  return "Belum ada yang kena. Ronde berikutnya pasti bisa.";
}

export function ResultSummary({
  results,
  context,
  stats,
  headingRef,
  instant = false,
}: {
  results: readonly boolean[];
  /** Mode and date, e.g. "Indonesia · Harian 13 Okt". */
  context: string;
  stats: readonly { label: string; value: string | number; className?: string }[];
  headingRef?: Ref<HTMLHeadingElement>;
  instant?: boolean;
}) {
  const score = results.filter(Boolean).length;
  return (
    <div className="tp-summary" data-instant={instant || undefined}>
      <p className="tp-summary-context">{context}</p>
      <h2 ref={headingRef} tabIndex={-1} className="tp-summary-heading">
        <span className="tp-summary-score">
          {score}
          <span className="tp-summary-total" aria-hidden>
            /{results.length}
          </span>
          <span className="tp-sr-only"> dari {results.length} benar.</span>
        </span>
        <span className="tp-summary-verdict">
          {verdict(score, results.length)}
        </span>
      </h2>
      <div
        className="tp-summary-dots"
        role="img"
        aria-label={results
          .map((v, i) => `Soal ${i + 1} ${v ? "benar" : "salah"}`)
          .join(", ")}
      >
        {results.map((correct, i) => (
          <span
            key={i}
            className="tp-summary-dot"
            data-correct={correct || undefined}
            style={{ "--i": i } as CSSProperties}
          >
            {correct ? (
              <Check size={14} strokeWidth={2.5} aria-hidden />
            ) : (
              <X size={14} strokeWidth={2.5} aria-hidden />
            )}
          </span>
        ))}
      </div>
      <dl
        className="tp-summary-stats"
        style={{ gridTemplateColumns: `repeat(${stats.length}, 1fr)` }}
      >
        {stats.map((stat) => (
          <div key={stat.label} className={stat.className}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <style>{`
.tp-summary {
  --tp-summary-ink: var(--home-ink, oklch(0.18 0.008 254));
  --tp-summary-bg: var(--home-bg, oklch(0.985 0.002 254));
  --tp-summary-muted: var(--home-muted, oklch(0.42 0.014 254));
  --tp-summary-line: var(--home-line, oklch(0.18 0.008 254 / 0.18));
  background: var(--tp-stage, color-mix(in oklab, var(--tp-summary-ink) 4%, var(--tp-summary-bg)));
  color: var(--tp-summary-ink);
  border-radius: 20px;
  padding: 20px 20px 4px;
  text-align: start;
  font-variant-numeric: tabular-nums;
  animation: tp-summary-in 500ms ${SPRING} both;
}
.tp-summary-context {
  margin: 0;
  font-size: 13px;
  line-height: 1.4;
  color: var(--tp-summary-muted);
}
.tp-summary-heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 8px 0 0;
  font-weight: 600;
}
.tp-summary-heading:focus-visible {
  outline: 2px solid var(--home-focus, var(--tp-summary-ink));
  outline-offset: 4px;
  border-radius: 8px;
}
.tp-summary-score {
  font-size: 64px;
  line-height: 1;
  letter-spacing: -0.045em;
}
.tp-summary-total {
  margin-inline-start: 4px;
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.02em;
  color: var(--tp-summary-muted);
}
.tp-summary-verdict {
  font-size: 17px;
  line-height: 1.4;
  font-weight: 500;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.tp-summary-dots {
  display: flex;
  gap: 6px;
  margin-top: 20px;
}
.tp-summary-dot {
  flex: 1;
  max-width: 28px;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 999px;
  color: var(--tp-summary-muted);
  box-shadow: inset 0 0 0 1px var(--tp-summary-line);
  animation: tp-summary-dot 400ms ${SPRING} both;
  animation-delay: calc(120ms + var(--i) * 30ms);
}
.tp-summary-dot[data-correct] {
  background: var(--tp-summary-ink);
  color: var(--tp-summary-bg);
  box-shadow: none;
}
.tp-summary-stats {
  display: grid;
  margin: 20px 0 0;
  border-top: var(--tp-hairline, 1px) solid var(--tp-summary-line);
}
.tp-summary-stats > div {
  padding: 12px 0 16px;
}
.tp-summary-stats > div + div {
  padding-inline-start: 16px;
  border-inline-start: var(--tp-hairline, 1px) solid var(--tp-summary-line);
}
.tp-summary-stats > div:not(:last-child) {
  padding-inline-end: 16px;
}
.tp-summary-stats dt {
  font-size: 13px;
  line-height: 1.4;
  color: var(--tp-summary-muted);
}
.tp-summary-stats dd {
  margin: 2px 0 0;
  font-size: 24px;
  line-height: 1.2;
  font-weight: 600;
  letter-spacing: -0.025em;
}
.tp-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.tp-summary[data-instant],
.tp-summary[data-instant] * {
  animation: none;
}
@keyframes tp-summary-in {
  from { opacity: 0; transform: translateY(12px) scale(0.98); }
}
@keyframes tp-summary-dot {
  from { opacity: 0; transform: scale(0.7); }
}
@keyframes tp-summary-fade {
  from { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .tp-summary { animation-name: tp-summary-fade; animation-duration: 200ms; animation-timing-function: ease-out; }
  .tp-summary-dot { animation: none; }
}
`}</style>
    </div>
  );
}
