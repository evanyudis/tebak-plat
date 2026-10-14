"use client";
import {
  m as motion,
  LazyMotion,
  domAnimation,
  useReducedMotion,
} from "motion/react";
import type { ReactNode } from "react";

export function PlateReveal({
  front,
  back,
  revealed,
  instant = false,
}: {
  front: ReactNode;
  back: ReactNode;
  revealed: boolean;
  instant?: boolean;
}) {
  const reduced = useReducedMotion();
  const still = reduced || instant;
  return (
    <LazyMotion features={domAnimation}>
      <div style={{ perspective: 900, width: "100%", height: "100%" }}>
        <motion.div
          initial={false}
          animate={{ rotateX: still ? 0 : revealed ? 180 : 0 }}
          transition={
            still
              ? { duration: 0 }
              : { type: "spring", duration: 0.4, bounce: 0 }
          }
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            transformStyle: "preserve-3d",
          }}
        >
          <div
            aria-hidden={revealed}
            inert={revealed}
            style={{
              backfaceVisibility: "hidden",
              visibility: still && revealed ? "hidden" : "visible",
              width: "100%",
              height: "100%",
            }}
          >
            {front}
          </div>
          <div
            aria-hidden={!revealed}
            inert={!revealed}
            style={{
              backfaceVisibility: "hidden",
              visibility: !revealed ? "hidden" : "visible",
              position: "absolute",
              inset: 0,
              transform: still ? undefined : "rotateX(180deg)",
            }}
          >
            {back}
          </div>
        </motion.div>
      </div>
    </LazyMotion>
  );
}
