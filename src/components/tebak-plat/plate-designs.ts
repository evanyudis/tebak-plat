import { plateExamples } from "./plate-examples";
import type { WorldPlate } from "./data/types";

export type PlateModel = "private" | "legacy";
export type PlateDesign = {
  width: number;
  height: number;
  face: string;
  ink: string;
  glyphs: "condensed" | "regular" | "din";
  fontFamily: string;
  caption?: string;
  band?: string;
  rightBand?: string;
  eu?: boolean;
  outline?: string;
  stripes?: boolean;
  capHeight: number;
  source: string;
};

const indonesiaSource =
  "https://pid.kepri.polri.go.id/prosedur-pelayanan-tanda-nomor-kendaraan-bermotor-tnkb/";
export const indonesianModels: Record<PlateModel, PlateDesign> = {
  private: {
    width: 430, height: 135, face: "oklch(0.955 0.003 95)",
    ink: "oklch(0.18 0.002 95)", glyphs: "condensed",
    fontFamily: "D-DIN Condensed", capHeight: 74.25, source: indonesiaSource,
  },
  legacy: {
    width: 430, height: 135, face: "oklch(0.21 0.002 95)",
    ink: "oklch(0.955 0.003 95)", glyphs: "condensed",
    fontFamily: "D-DIN Condensed", capHeight: 74.25, source: indonesiaSource,
  },
};

// Layout references and national lettering names are catalogued in SOURCES.md.
// D-DIN is a licensed substitute, not a reproduction of national security fonts.
export const countryLayouts = {
  GB: { glyphs: "din", referenceFace: "Charles Wright 2001", cap: 0.72 },
  FR: { glyphs: "regular", referenceFace: "SIV homologated lettering", cap: 0.71 },
  DE: { glyphs: "din", referenceFace: "FE-Schrift", cap: 0.71 },
  NL: { glyphs: "regular", referenceFace: "RDW lettering", cap: 0.71 },
  ES: { glyphs: "regular", referenceFace: "Spanish anti-tamper lettering", cap: 0.71 },
  BE: { glyphs: "regular", referenceFace: "DIV lettering", cap: 0.71 },
  IE: { glyphs: "regular", referenceFace: "Irish prescribed lettering", cap: 0.57 },
  PT: { glyphs: "regular", referenceFace: "Portuguese prescribed lettering", cap: 0.71 },
  IT: { glyphs: "regular", referenceFace: "Italian prescribed lettering", cap: 0.71 },
  SE: { glyphs: "din", referenceFace: "Transportstyrelsen lettering", cap: 0.71 },
  FI: { glyphs: "din", referenceFace: "Finnish prescribed lettering", cap: 0.65 },
  NO: { glyphs: "din", referenceFace: "Norwegian prescribed lettering", cap: 0.71 },
  DK: { glyphs: "din", referenceFace: "Danish prescribed lettering", cap: 0.71 },
  AT: { glyphs: "din", referenceFace: "Austrian prescribed lettering", cap: 0.67 },
  CZ: { glyphs: "regular", referenceFace: "Czech prescribed lettering", cap: 0.71 },
  LU: { glyphs: "din", referenceFace: "Luxembourg prescribed lettering", cap: 0.71 },
  EE: { glyphs: "din", referenceFace: "Estonian prescribed lettering", cap: 0.70 },
  LT: { glyphs: "din", referenceFace: "Lithuanian prescribed lettering", cap: 0.71 },
  NZ: { glyphs: "din", referenceFace: "New Zealand prescribed lettering", cap: 0.60 },
  AU: { glyphs: "regular", referenceFace: "NSW general issue lettering", cap: 0.58 },
  PL: { glyphs: "din", referenceFace: "Polish prescribed lettering", cap: 0.69 },
  RO: { glyphs: "din", referenceFace: "Romanian DIN-style lettering", cap: 0.70 },
  BG: { glyphs: "din", referenceFace: "Bulgarian prescribed lettering", cap: 0.71 },
} as const;

export function plateDesign(world?: WorldPlate, model: PlateModel = "private"): PlateDesign | null {
  if (!world) return indonesianModels[model];
  const verified = plateExamples.find((entry) => entry.id === world.id && entry.status === "verified");
  if (!verified || !(world.id in countryLayouts)) return null;
  const layout = countryLayouts[world.id as keyof typeof countryLayouts];
  const height = 430 / verified.ratio;
  return {
    width: 430, height, face: verified.background, ink: verified.ink,
    glyphs: layout.glyphs,
    fontFamily: layout.glyphs === "din" ? "D-DIN" : "D-DIN Condensed",
    capHeight: height * layout.cap,
    band: verified.band, rightBand: verified.rightBand,
    eu: !!verified.band && verified.id !== "NO",
    caption: ["IE", "AU"].includes(verified.id) ? verified.caption : undefined,
    outline: verified.id === "DK" ? "oklch(0.47 0.18 25)" : undefined,
    stripes: verified.id === "AT",
    source: verified.source.url,
  };
}
