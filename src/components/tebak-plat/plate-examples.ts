import { worldPlates } from "./data/world-plates";
import type { WorldPlate } from "./data/types";

// Additional sourced distractors keep the v1 daily answer/plate sequence stable.
export const redPlateExamples: WorldPlate[] = [
  {
    id: "PL", name: "Polandia", group: "Eropa", status: "verified",
    source: { url: "https://eli.gov.pl/api/acts/DU/2024/1709/text.html", document: "Poland: 2024 vehicle registration regulation, §§27(9), 28 and Annex 12", accessed: "2026-10-14" },
    crossCheck: { url: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Poland", document: "Polish temporary and export plate formats", accessed: "2026-10-14" },
    pattern: "W1 ####", background: "white", ink: "oklch(0.43 0.15 25)",
    band: "PL", ratio: 520 / 114,
    series: "Pelat sementara / ekspor", detail: "Tulisan merah pada dasar putih; bukan pelat pribadi permanen. Segel validasi dihilangkan.",
  },
  {
    id: "RO", name: "Rumania", group: "Eropa", status: "verified",
    source: { url: "https://hub.mai.gov.ro/serviciu/view?id=77", document: "Romanian MAI: provisional circulation authorisation (red numbers)", accessed: "2026-10-14" },
    crossCheck: { url: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Romania", document: "Romanian short-term temporary plates: EU strip and zero-led serial", accessed: "2026-10-14" },
    pattern: "B 0#####", background: "white", ink: "oklch(0.43 0.15 25)",
    band: "RO", ratio: 520 / 112,
    series: "Pelat sementara jangka pendek", detail: "Kode wilayah dan angka diawali nol, merah pada putih. Ini contoh izin sementara, bukan pelat permanen.",
  },
  {
    id: "BG", name: "Bulgaria", group: "Eropa", status: "verified",
    source: { url: "https://mvr.bg/opp/административни-услуги/услуги-по-регистрация-на-пс/предоставяне-на-трета-регистрационна-табела-за-превозно-средство", document: "Bulgarian MVR: third registration plate for a vehicle", accessed: "2026-10-14" },
    crossCheck: { url: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Bulgaria", document: "Bulgarian repeater plates, red lettering on white since June 2015", accessed: "2026-10-14" },
    pattern: "CA 1#### AB", background: "white", ink: "oklch(0.43 0.15 25)",
    band: "BG", ratio: 520 / 110,
    series: "Pelat pengulang untuk rak bagasi", detail: "Pelat ketiga bertulisan merah pada putih, dengan satu angka tambahan. Bukan pelat dealer; bentuk huruf yang sama dengan Latin dipakai pada ilustrasi.",
  },
];
export const plateExamples: WorldPlate[] = [...worldPlates, ...redPlateExamples];
