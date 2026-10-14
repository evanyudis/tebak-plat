"use client";
import { LazyMotion, domMax, m } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";
import type { WorldPlate } from "./data/types";
import { plateGeometry, type PlateDimensions } from "./plate-geometry";

const motionPreference = "(prefers-reduced-motion: reduce)";
function subscribeMotionPreference(update: () => void) {
  const query = window.matchMedia(motionPreference);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const readMotionPreference = () => window.matchMedia(motionPreference).matches;
const serverMotionPreference = () => true;

export function PlateFrame({ world, dimensions, children, className, instant = false }: {
  world?: WorldPlate;
  dimensions?: PlateDimensions;
  children: ReactNode;
  className?: string;
  instant?: boolean;
}) {
  const reduced = useSyncExternalStore(subscribeMotionPreference, readMotionPreference, serverMotionPreference);
  const { width, height } = plateGeometry(world, dimensions);
  return (
    <LazyMotion features={domMax}>
      <m.div className={className} layout initial={false}
        transition={{ layout: reduced || instant ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0 } }}
        data-plate-frame={`${width} ${height}`}
        style={{ position: "relative", width: "100%", aspectRatio: `${width} / ${height}` }}>
        {children}
      </m.div>
    </LazyMotion>
  );
}
