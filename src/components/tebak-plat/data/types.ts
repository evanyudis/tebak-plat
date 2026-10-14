export type Source = { url: string; document: string; accessed: string };
export type PlateEntry = {
  id: string;
  name: string;
  group: string;
  status: "verified" | "unverified";
  source: Source;
  crossCheck?: Source;
  detail: string;
};
export type IndonesianPlate = PlateEntry & { prefix: string; scope: string[] };
export type WorldPlate = PlateEntry & {
  pattern: string;
  background: string;
  ink: string;
  band?: string;
  rightBand?: string;
  caption?: string;
  ratio: number;
  series: string;
  dimensions?: [number, number];
};
