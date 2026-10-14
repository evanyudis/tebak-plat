"use client";
import {
  AnimatePresence,
  m as motion,
  LazyMotion,
  domAnimation,
  useReducedMotion,
} from "motion/react";

export function StreakCounter({
  value,
  instant = false,
}: {
  value: number;
  instant?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <LazyMotion features={domAnimation}>
      <span
        role="img"
        aria-label={`Streak ${value}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontVariantNumeric: "tabular-nums",
          minWidth: 44,
        }}
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={{
            scale: reduced || instant ? 1 : Math.min(1.2, 1 + value * 0.025),
            opacity: value ? 1 : 0.45,
          }}
          transition={{ duration: reduced || instant ? 0 : 0.15 }}
        >
          ♨
        </motion.span>
        <span
          style={{
            display: "inline-grid",
            overflow: "hidden",
            minWidth: "2ch",
            height: "1.5em",
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={value}
              initial={reduced || instant ? false : { y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduced || instant ? 0 : -12, opacity: 0 }}
              transition={{ duration: reduced || instant ? 0 : 0.15 }}
              style={{ gridArea: "1 / 1" }}
            >
              {value}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </LazyMotion>
  );
}
