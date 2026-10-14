import { idPlates } from "./data/id-plates";
import { worldPlates } from "./data/world-plates";
import type { PlateEntry } from "./data/types";
export type Mode = "daerah" | "negara";
export type Round = { answer: string; plate: string; options: PlateEntry[] };
export const DATA_VERSION = "v1";
export const ROUND_COUNT = 10;

export function rng(seed: string) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function makeRounds(mode: Mode, seed: string): Round[] {
  const random = rng(`${DATA_VERSION}:${mode}:${seed}`);
  const pool: PlateEntry[] = (
    mode === "daerah" ? idPlates : worldPlates
  ).filter((p) => p.status === "verified");
  return shuffle(pool, random)
    .slice(0, ROUND_COUNT)
    .map((answer) => {
      const others = pool.filter((p) => p.id !== answer.id);
      const same = shuffle(
        others.filter((p) => p.group === answer.group),
        random,
      );
      const rest = shuffle(
        others.filter((p) => p.group !== answer.group),
        random,
      );
      const distractors = [...same, ...rest].slice(0, 3);
      const plate =
        mode === "daerah"
          ? `${answer.id} ${1000 + Math.floor(random() * 9000)} ${"ABCDEFGHJKLMNPRSTUVWXYZ"[Math.floor(random() * 21)]}${"ABCDEFGHJKLMNPRSTUVWXYZ"[Math.floor(random() * 21)]}`
          : worldPlates
              .find((p) => p.id === answer.id)!
              .pattern.replace(/#+/g, (digits) =>
                String(
                  10 ** (digits.length - 1) +
                    Math.floor(random() * (9 * 10 ** (digits.length - 1))),
                ),
              );
      return {
        answer: answer.id,
        plate,
        options: shuffle([answer, ...distractors], random),
      };
    });
}
export function stats(results: readonly boolean[]) {
  let score = 0,
    streak = 0,
    best = 0;
  for (const correct of results) {
    score += Number(correct);
    streak = correct ? streak + 1 : 0;
    best = Math.max(best, streak);
  }
  return { score, streak, best };
}
export function normalizePlate(input: string) {
  return input
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replace(/[\s.\-–]+/g, "");
}
export function lookupPlate(input: string) {
  const match = /^([A-Z]{1,2})([1-9]\d{0,3})([A-Z]{0,3})$/.exec(
    normalizePlate(input),
  );
  if (!match)
    return {
      ok: false as const,
      message: "Hmm, formatnya belum pas. Coba L 1234 AB, ya.",
    };
  const [, prefix, number, suffix] = match;
  const entry = idPlates.find(
    (p) => p.prefix === prefix && p.status === "verified",
  );
  if (!entry)
    return {
      ok: false as const,
      message:
        "Kode ini belum ada di data terverifikasi. Coba kode daerah lain, ya.",
    };
  return {
    ok: true as const,
    entry,
    normalized: [prefix, number, suffix].filter(Boolean).join(" "),
    message: "Detail huruf belakang belum ada datanya.",
  };
}
export function isDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
}
export function jakartaDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)!.value)
    .join("-");
}
export function dateLabel(day: string) {
  return isDate(day)
    ? new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "short",
      }).format(new Date(`${day}T00:00:00Z`))
    : "Main bebas";
}
export function resultBits(results: readonly boolean[]) {
  return results.map((v) => (v ? "1" : "0")).join("");
}
export function parseResults(bits: string | undefined): boolean[] | null {
  return bits && /^[01]{10}$/.test(bits)
    ? [...bits].map((v) => v === "1")
    : null;
}
export function shareText(
  mode: Mode,
  day: string,
  results: readonly boolean[],
) {
  const { score, best } = stats(results);
  const grid = results.map((v) => (v ? "🟩" : "🟥"));
  return `Tebak Plat ${mode === "daerah" ? "🇮🇩" : "🌍"} ${dateLabel(day)} — ${score}/10 🔥${best}\n${grid.slice(0, 5).join("")}\n${grid.slice(5).join("")}\nBisa ngalahin aku?`;
}
export function gameUrl(
  origin: string,
  mode: Mode,
  seed: string,
  day?: string,
  results?: readonly boolean[],
) {
  const url = new URL("/tebak-plat", origin);
  url.searchParams.set("mode", mode);
  url.searchParams.set(day ? "d" : "seed", day ?? seed);
  url.searchParams.set("v", DATA_VERSION);
  if (results?.length === ROUND_COUNT)
    url.searchParams.set("r", resultBits(results));
  return url.toString();
}
