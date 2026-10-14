import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { TebakPlatApp } from "@/components/tebak-plat/app";
import { gameInter } from "@/components/tebak-plat/font";
import { isDate, parseResults, stats } from "@/components/tebak-plat/game";
import "@/components/tebak-plat/tebak-plat.css";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const params = await searchParams;
  const results = parseResults(
    typeof params.r === "string" ? params.r : undefined,
  );
  const title = results
    ? `Tebak Plat — ${stats(results).score}/10. Bisa ngalahin aku?`
    : "Tebak Plat — permainan kecil di perjalanan";
  const query = new URLSearchParams();
  for (const key of ["mode", "d", "seed", "r"])
    if (typeof params[key] === "string") query.set(key, params[key]);
  const origin = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://www.evanyudis.com";
  const image = `${origin}/tebak-plat/og?${query}`;
  return {
    title,
    description:
      "Sepuluh plat, empat pilihan. Tebak daerah Indonesia atau negara, lalu ajak temanmu main.",
    robots: { index: false, follow: false },
    openGraph: {
      title,
      locale: "id_ID",
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}
export default async function TebakPlatPage({ searchParams }: Props) {
  const p = await searchParams;
  const day = typeof p.d === "string" && isDate(p.d) ? p.d : undefined;
  const initialConfig = {
    mode: p.mode === "negara" ? ("negara" as const) : ("daerah" as const),
    seed:
      day ??
      ((typeof p.seed === "string" ? p.seed.slice(0, 100) : "") ||
        randomUUID()),
    day,
    lookup: typeof p.cek === "string" ? p.cek.slice(0, 30) : "",
    friend: parseResults(typeof p.r === "string" ? p.r : undefined),
  };
  return (
    <div className={`${gameInter.variable} flex flex-1`}>
      <TebakPlatApp initialConfig={initialConfig} />
    </div>
  );
}
