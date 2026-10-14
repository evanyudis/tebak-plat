"use client";
import { m as motion, LazyMotion, domAnimation } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribe(update: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
/** Server and hydration render as reduced, so the face transforms update after hydration instead of mismatching. */
function useReduced() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );
}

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
  const reduced = useReduced();
  const still = reduced || instant;
  const fade = reduced && !instant;
  const faceFade = { duration: fade ? 0.18 : 0, ease: "easeOut" } as const;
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
              visibility: still && revealed && !fade ? "hidden" : "visible",
              width: "100%",
              height: "100%",
            }}
          >
            <motion.div
              initial={false}
              animate={{ opacity: fade && revealed ? 0 : 1 }}
              transition={faceFade}
              style={{ width: "100%", height: "100%" }}
            >
              {front}
            </motion.div>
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
            <motion.div
              initial={false}
              animate={{ opacity: fade && !revealed ? 0 : 1 }}
              transition={faceFade}
              style={{ width: "100%", height: "100%" }}
            >
              {back}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </LazyMotion>
  );
}
