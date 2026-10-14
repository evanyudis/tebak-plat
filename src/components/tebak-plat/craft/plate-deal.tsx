"use client";
import {
  m,
  LazyMotion,
  domAnimation,
  useAnimationControls,
  useReducedMotion,
} from "motion/react";
import { useEffect, type ReactNode } from "react";

/** Copy this file into any React app with `motion` installed. */
export function PlateDeal({
  children,
  dealKey,
  instant = false,
}: {
  children: ReactNode;
  dealKey: string;
  instant?: boolean;
}) {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  useEffect(() => {
    controls.start({
      opacity: 1,
      y: instant || reduced ? 0 : [-8, 3, 0],
      rotate: 0,
      transition: instant
        ? { duration: 0 }
        : reduced
          ? { duration: 0.15, ease: "easeOut" }
          : { duration: 0.34, times: [0, 0.7, 1], ease: [0.22, 1, 0.36, 1] },
    });
    return () => controls.stop();
  }, [controls, dealKey, instant, reduced]);
  return (
    <LazyMotion features={domAnimation}>
      <m.div
        key={dealKey}
        initial={instant ? false : reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
        animate={controls}
        onPointerDown={() => {
          controls.stop();
          controls.set({ opacity: 1, y: 0, rotate: 0 });
        }}
        style={{ position: "relative", width: "100%", height: "100%" }}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
}
