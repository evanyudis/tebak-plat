import { describe, expect, it } from "vitest";
import { idPlates } from "../../src/components/tebak-plat/data/id-plates";
import { worldPlates } from "../../src/components/tebak-plat/data/world-plates";
import {
  DATA_VERSION,
  gameUrl,
  isDate,
  jakartaDay,
  lookupPlate,
  makeRounds,
  normalizePlate,
  parseResults,
  shareText,
  stats,
} from "../../src/components/tebak-plat/game";

describe("plate input", () => {
  it.each([
    "L 1234 AB",
    "l1234ab",
    "  l   1234\tab ",
    "L-1234-AB",
    "L.1234.AB",
    "Ｌ１２３４ＡＢ",
    "L\u00a01234\u00a0AB",
  ])("normalizes %s", (input) => {
    expect(normalizePlate(input)).toBe("L1234AB");
    expect(lookupPlate(input)).toMatchObject({
      ok: true,
      normalized: "L 1234 AB",
      entry: { name: "Surabaya" },
    });
  });
  it("handles B 1 RI and prefix-only detail honestly", () => {
    expect(lookupPlate("B 1 RI")).toMatchObject({
      ok: true,
      entry: { prefix: "B" },
      message: "Detail huruf belakang belum ada datanya.",
    });
  });
  it.each([
    "",
    "garbage",
    "L 0000 AB",
    "L 12345 AB",
    "LLL 1234 AB",
    "L 1234 ABCD",
    "L/1234/AB",
    "L1234🚗",
    "L1234<script>",
    "CD 1 AB",
    "S 1234 AB",
  ])("rejects invalid or unverified input %s", (input) =>
    expect(lookupPlate(input).ok).toBe(false),
  );
  it.each(idPlates)("looks up verified prefix $prefix", (entry) =>
    expect(lookupPlate(`${entry.prefix} 1234 AB`)).toMatchObject({
      ok: true,
      entry,
    }),
  );
});
describe("verified data", () => {
  it("requires provenance and unique IDs for every entry", () => {
    for (const dataset of [idPlates, worldPlates]) {
      expect(new Set(dataset.map((e) => e.id)).size).toBe(dataset.length);
      for (const entry of dataset) {
        expect(entry.source.url).toMatch(/^https:\/\//);
        expect(entry.source.document.length).toBeGreaterThan(10);
        expect(isDate(entry.source.accessed)).toBe(true);
        expect(entry.status).toBe("verified");
      }
    }
    expect(worldPlates.length).toBeGreaterThanOrEqual(20);
  });
});
describe("deterministic game", () => {
  it.each(["daerah", "negara"] as const)(
    "reproduces all rounds and choices in %s",
    (mode) => {
      expect(makeRounds(mode, "2026-10-13")).toEqual(
        makeRounds(mode, "2026-10-13"),
      );
      expect(makeRounds(mode, "2026-10-14")).not.toEqual(
        makeRounds(mode, "2026-10-13"),
      );
    },
  );
  it("guarantees ten unique answers and four distinct options for many seeds", () => {
    for (const mode of ["daerah", "negara"] as const)
      for (let seed = 0; seed < 200; seed++) {
        const rounds = makeRounds(mode, String(seed));
        expect(rounds).toHaveLength(10);
        expect(new Set(rounds.map((r) => r.answer)).size).toBe(10);
        for (const r of rounds) {
          expect(r.options).toHaveLength(4);
          expect(new Set(r.options.map((p) => p.id)).size).toBe(4);
          expect(r.options.filter((p) => p.id === r.answer)).toHaveLength(1);
          expect(r.options.every((p) => p.status === "verified")).toBe(true);
          if (mode === "daerah")
            expect(lookupPlate(r.plate)).toMatchObject({
              ok: true,
              entry: { prefix: r.answer },
            });
        }
      }
  });
  it("prefers same-island distractors where available", () => {
    for (const r of makeRounds("daerah", "java")) {
      const answer = r.options.find((o) => o.id === r.answer)!;
      if (answer.group === "Jawa")
        expect(r.options.every((o) => o.group === "Jawa")).toBe(true);
    }
  });
});
describe("score and sharing", () => {
  const results = [
    true,
    true,
    false,
    true,
    true,
    true,
    false,
    true,
    true,
    true,
  ];
  it("resets streak on wrong answers and keeps the best", () => {
    expect(stats(results)).toEqual({ score: 8, streak: 3, best: 3 });
    expect(stats([true, true, true, true, false])).toEqual({
      score: 4,
      streak: 0,
      best: 4,
    });
    expect(stats([])).toEqual({ score: 0, streak: 0, best: 0 });
  });
  it("produces two five-cell rows", () =>
    expect(shareText("daerah", "2026-10-13", results)).toBe(
      "Tebak Plat 🇮🇩 13 Okt — 8/10 🔥3\n🟩🟩🟥🟩🟩\n🟩🟥🟩🟩🟩\nBisa ngalahin aku?",
    ));
  it("preserves mode, seed, data version and results in the challenge URL", () => {
    const url = new URL(
      gameUrl(
        "https://www.evanyudis.com",
        "negara",
        "free-seed",
        undefined,
        results,
      ),
    );
    expect(url.searchParams.get("mode")).toBe("negara");
    expect(url.searchParams.get("seed")).toBe("free-seed");
    expect(url.searchParams.get("v")).toBe(DATA_VERSION);
    expect(parseResults(url.searchParams.get("r")!)).toEqual(results);
    const daily = new URL(
      gameUrl(url.origin, "daerah", "x", "2026-10-13", results),
    );
    expect(daily.searchParams.get("d")).toBe("2026-10-13");
    expect(daily.searchParams.has("seed")).toBe(false);
  });
  it.each(["111", "10101010101", "abcdefghij", "111111111x"])(
    "rejects malformed shared results %s",
    (bits) => expect(parseResults(bits)).toBeNull(),
  );
  it("validates dates including leap days and uses Jakarta midnight", () => {
    expect(isDate("2026-02-29")).toBe(false);
    expect(isDate("2024-02-29")).toBe(true);
    expect(isDate("2026-10-13")).toBe(true);
    expect(jakartaDay(new Date("2026-10-12T18:00:00Z"))).toBe("2026-10-13");
  });
});

it("avoids leading-zero serials for ordinary German, Finnish, Norwegian, Austrian and NZ plates", () => {
  const restricted = new Set(["DE", "FI", "NO", "AT", "NZ"]);
  for (let seed = 0; seed < 100; seed++) {
    for (const round of makeRounds("negara", String(seed))) {
      if (restricted.has(round.answer)) {
        for (const digits of round.plate.match(/\d+/g) ?? [])
          expect(digits[0]).not.toBe("0");
      }
    }
  }
});
