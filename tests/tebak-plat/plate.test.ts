import { describe, expect, it } from "vitest";
import { worldPlates } from "../../src/components/tebak-plat/data/world-plates";
import { plateExamples, redPlateExamples } from "../../src/components/tebak-plat/plate-examples";
import { indonesianModels, plateDesign } from "../../src/components/tebak-plat/plate-designs";
import { plateLettering } from "../../src/components/tebak-plat/plate-typography";
import { matchCountryOptions } from "../../src/components/tebak-plat/plate-choices";
import { makeRounds } from "../../src/components/tebak-plat/game";

describe("plate materials and sourced layouts", () => {
  it("reserves the 430 by 135 blank for both Indonesian models", () => {
    for (const model of Object.values(indonesianModels)) {
      expect(model.width).toBe(430);
      expect(model.height).toBe(135);
      expect(model.capHeight).toBeCloseTo(74.25);
      expect(model.source).toMatch(/^https:\/\//);
    }
    expect(indonesianModels.legacy.ink).toBe(indonesianModels.private.face);
  });
  it("supports every existing verified country and rejects an unknown design", () => {
    for (const country of plateExamples) {
      const design = plateDesign(country)!;
      expect(design).not.toBeNull();
      expect(design.width / design.height).toBeCloseTo(country.ratio);
      expect(design.face).toBe(country.background);
      expect(design.ink).toBe(country.ink);
      expect(design.source).toBe(country.source.url);
    }
    expect(plateDesign({ ...worldPlates[0], id: "UNSOURCED" })).toBeNull();
    expect(plateDesign(worldPlates.find((entry) => entry.id === "NO"))!.eu).toBe(false);
  });
  it("fits the longest registrations without changing the cap height", () => {
    for (const text of ["B 1459 ZOD", "BB 8888 WWW", "B 1 RI"]) {
      const run = plateLettering(text, "condensed", 74.25, 360);
      expect(run.width * run.fit).toBeLessThanOrEqual(360);
      expect(run.paths.filter((glyph) => glyph.d).length).toBe(text.replaceAll(" ", "").length);
    }
    expect(plateLettering("10 · 29", "regular", 17, 90).width).toBeLessThan(90);
  });
});

describe("similar-looking country choices", () => {
  it("preserves all seeded plates and answers while matching face colours", () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const original of makeRounds("negara", String(seed))) {
        const round = matchCountryOptions(original);
        expect(round.answer).toBe(original.answer);
        expect(round.plate).toBe(original.plate);
        expect(new Set(round.options.map((entry) => entry.id)).size).toBe(4);
        expect(round.options.some((entry) => entry.id === round.answer)).toBe(true);
        const answer = worldPlates.find((entry) => entry.id === round.answer)!;
        for (const option of round.options) {
          const entry = plateExamples.find((entry) => entry.id === option.id)!;
          expect(entry.background).toBe(answer.background);
        }
        expect(matchCountryOptions(original)).toEqual(round);
      }
    }
  });
  it("gives Belgium three sourced red-lettered distractors", () => {
    const belgium = worldPlates.find((entry) => entry.id === "BE")!;
    const round = matchCountryOptions({ answer: "BE", plate: "1-ABC-123", options: [belgium] });
    expect(new Set(round.options.map((entry) => entry.id))).toEqual(new Set(["BE", "PL", "RO", "BG"]));
    for (const entry of redPlateExamples) {
      expect(entry.source.url).toMatch(/^https:\/\//);
      expect(entry.crossCheck?.url).toMatch(/^https:\/\//);
      expect(entry.status).toBe("verified");
    }
  });

});

describe("one millimetre coordinate system", () => {
  it("uses equal visible rim insets for ID, EU and the US size fixture", async () => {
    const { plateGeometry } = await import("../../src/components/tebak-plat/plate-geometry");
    const france = worldPlates.find((entry) => entry.id === "FR")!;
    for (const geometry of [plateGeometry(), plateGeometry(france), plateGeometry(undefined, [305, 152])]) {
      const { rim, width, height, stroke } = geometry;
      expect([rim.x - stroke / 2, rim.y - stroke / 2,
        width - rim.x - rim.width - stroke / 2, height - rim.y - rim.height - stroke / 2]).toEqual([4, 4, 4, 4]);
      expect(rim.rx).toBe(geometry.outerRadius - rim.x);
    }
    expect(plateGeometry(france)).toMatchObject({ width: 520, height: 110 });
  });
});
