"use client";
import { AnimatePresence, m, LazyMotion, domAnimation } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribe(update: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
function useReduced() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );
}

type Deal = { instant: boolean; reduced: boolean };
const fade = { duration: 0.18, ease: "easeOut" } as const;
const none = { duration: 0 } as const;
const spring = { type: "spring", duration: 0.4, bounce: 0 } as const;
const leave = { duration: 0.14, ease: [0.4, 0, 1, 1] } as const;
const variants = {
  initial: ({ reduced }: Deal) =>
    reduced ? { opacity: 0 } : { opacity: 0, y: -8 },
  shown: ({ instant, reduced }: Deal) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: instant ? none : reduced ? fade : spring,
  }),
  gone: ({ instant, reduced }: Deal) => ({
    opacity: 0,
    y: reduced ? 0 : 8,
    scale: reduced ? 1 : 0.98,
    transition: instant ? none : reduced ? fade : leave,
  }),
};

/**
 * Copy this file into any React app with `motion` installed.
 * The leaving card keeps the children it was rendered with, so it exits showing its own content
 * before the next card enters. Reduced motion overlaps both cards in one grid cell and cross-fades.
 */
export function PlateDeal({
  children,
  dealKey,
  instant = false,
  onExitComplete,
}: {
  children: ReactNode;
  dealKey: string;
  instant?: boolean;
  onExitComplete?: () => void;
}) {
  const reduced = useReduced();
  const deal: Deal = { instant, reduced };
  return (
    <LazyMotion features={domAnimation}>
      <div style={{ display: "grid", width: "100%", height: "100%" }}>
        <AnimatePresence
          initial={false}
          mode={reduced ? "sync" : "wait"}
          custom={deal}
          onExitComplete={onExitComplete}
        >
          <m.div
            key={dealKey}
            data-deal={dealKey}
            custom={deal}
            variants={variants}
            initial="initial"
            animate="shown"
            exit="gone"
            style={{ gridArea: "1 / 1", width: "100%", height: "100%" }}
          >
            {children}
          </m.div>
        </AnimatePresence>
      </div>
    </LazyMotion>
  );
}
