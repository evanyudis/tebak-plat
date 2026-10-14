import type { WorldPlate } from "./data/types";

export type PlateDimensions = readonly [width: number, height: number];

export function plateGeometry(world?: WorldPlate, dimensions?: PlateDimensions) {
  const width = dimensions?.[0] ?? world?.dimensions?.[0] ?? (world ? 520 : 430);
  const height = dimensions?.[1] ?? world?.dimensions?.[1] ?? (world ? Math.round(width / world.ratio * 100) / 100 : 135);
  const stroke = 2;
  const inset = 4;
  const rimInset = inset + stroke / 2;
  const outerRadius = 8;
  const faceInset = rimInset + stroke / 2;
  const bandWidth = world?.band ? 45 : 0;
  const rightBandWidth = world?.rightBand !== undefined ? 45 : 0;
  const left = faceInset + bandWidth;
  const right = width - faceInset - rightBandWidth;
  return {
    width, height, stroke, inset, outerRadius, faceInset, bandWidth, rightBandWidth,
    rim: { x: rimInset, y: rimInset, width: width - rimInset * 2, height: height - rimInset * 2, rx: outerRadius - rimInset },
    face: { left, right, top: faceInset, bottom: height - faceInset, cx: (left + right) / 2, cy: height / 2 },
    backdrop: { overhang: 3, rotation: -2 },
  };
}
