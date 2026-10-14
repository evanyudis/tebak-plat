"use client";
import { Check, X } from "lucide-react";
import {
  m as motion,
  LazyMotion,
  domAnimation,
  useReducedMotion,
} from "motion/react";

export function ResultReceipt({
  results,
  title = "Tebak Plat",
  subtitle = "Main bebas",
  instant = false,
}: {
  results: readonly boolean[];
  title?: string;
  subtitle?: string;
  instant?: boolean;
}) {
  const reduced = useReducedMotion();
  let streak = 0,
    best = 0;
  results.forEach((v) => {
    streak = v ? streak + 1 : 0;
    best = Math.max(best, streak);
  });
  return (
    <LazyMotion features={domAnimation}>
      <motion.div
        whileTap={reduced || instant ? undefined : { y: -3 }}
        className="tp-receipt"
        style={{
          width: "100%",
          maxWidth: 340,
          marginInline: "auto",
          padding: "28px 24px 32px",
          background: "var(--tp-paper, oklch(0.975 0.008 95))",
          color: "var(--tp-paper-ink, oklch(0.29 0 0))",
          fontFamily: "inherit",
          fontVariantNumeric: "tabular-nums",
          textAlign: "center",
          boxShadow: "var(--tp-paper-shadow, 0 8px 24px rgb(0 0 0 / 0.16))",
        }}
      >
        <p style={{ fontSize: 22, margin: 0, textTransform: "uppercase" }}>
          {title}
        </p>
        <p
          style={{
            fontSize: 14,
            margin: "8px 0 20px",
            textTransform: "uppercase",
          }}
        >
          {subtitle}
        </p>
        <div aria-hidden style={{ whiteSpace: "nowrap", overflow: "hidden" }}>
          ---------------------------
        </div>
        <p
          style={{
            fontSize: 40,
            margin: "16px 0",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {results.filter(Boolean).length}
          <span style={{ fontSize: 20 }}> / 10</span>
        </p>
        <div
          role="img"
          aria-label={results
            .map((v, i) => `Soal ${i + 1}: ${v ? "benar" : "salah"}`)
            .join(". ")}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: 8,
            maxWidth: 236,
            margin: "0 auto 20px",
          }}
        >
          {results.map((v, i) => (
            <motion.span
              key={i}
              aria-hidden
              initial={reduced || instant ? false : { rotateX: 70, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              transition={{
                duration: reduced || instant ? 0 : 0.22,
                delay: reduced || instant ? 0 : i * 0.03,
              }}
              style={{
                display: "grid",
                placeItems: "center",
                border: "1px solid currentColor",
                borderRadius: 4,
                height: 38,
                background: v
                  ? "var(--tp-paper-ink, oklch(0.29 0 0))"
                  : "transparent",
                color: v
                  ? "var(--tp-paper, oklch(0.975 0.008 95))"
                  : "var(--tp-paper-ink, oklch(0.29 0 0))",
                fontSize: 20,
              }}
            >
              {v ? (
                <Check size={20} strokeWidth={2} />
              ) : (
                <X size={20} strokeWidth={2} />
              )}
            </motion.span>
          ))}
        </div>
        <p
          style={{
            display: "flex",
            justifyContent: "space-between",
            margin: "0 0 12px",
            fontSize: 16,
          }}
        >
          <span>Streak terbaik</span>
          <span>{best}</span>
        </p>
        <div aria-hidden style={{ whiteSpace: "nowrap", overflow: "hidden" }}>
          ===========================
        </div>
        <style>{`.tp-receipt{mask-image:linear-gradient(black,black),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='4'%3E%3Cpath d='M0 0H8V2L6 4L4 2L2 4L0 2Z' fill='black'/%3E%3C/svg%3E");mask-size:100% calc(100% - 4px),8px 4px;mask-position:top,bottom;mask-repeat:no-repeat,repeat-x}`}</style>
      </motion.div>
    </LazyMotion>
  );
}
