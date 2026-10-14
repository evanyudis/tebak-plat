import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import Link from "next/link";
import { CraftDemo } from "@/components/tebak-plat/craft/demos";
import { gameInter } from "@/components/tebak-plat/font";
import { renderMdx } from "@/lib/content/mdx";
import "@/components/tebak-plat/tebak-plat.css";
import "./craft.css";
export const metadata = {
  title: "Craft — Evan Yudistira",
  description:
    "Six components from Tebak Plat. Try them, then take the code.",
  robots: { index: false },
};
export default async function CraftPage() {
  const root = fs.existsSync(path.join(process.cwd(), "content/craft"))
    ? process.cwd()
    : path.resolve(process.cwd(), "..");
  const directory = path.join(root, "content/craft");
  const entries = await Promise.all(
    fs
      .readdirSync(directory)
      .filter((f) => f.endsWith(".mdx"))
      .sort()
      .map(async (file) => {
        const { data, content } = matter(
          fs.readFileSync(path.join(directory, file), "utf8"),
        );
        const source = data.kind === "plate"
          ? `/* Self-hosted font assets required: src/fonts/tebak-plat/{D-DINCondensed-Bold,D-DINCondensed,D-DIN}.woff2.\nSource: https://github.com/amcchord/datto-d-din (SIL OFL 1.1). Preserve the localFont paths when copying.\nD-DIN licence\n${fs.readFileSync(path.join(root, "src/fonts/tebak-plat/D-DIN-COPYING.txt"), "utf8")}\n*/\n` + ["plate.tsx", "plate-geometry.ts", "plate-frame.tsx", "plate-designs.ts", "plate-typography.ts", "plate-glyphs.ts", "plate-examples.ts", "data/types.ts", "data/world-plates.ts"].map((filename) =>
              `// File: ${filename}\n${fs.readFileSync(path.join(root, "src/components/tebak-plat", filename), "utf8")}`,
            ).join("\n\n")
          : fs.readFileSync(
          path.join(
            root,
            "src/components/tebak-plat/craft",
            path.basename(data.file),
          ),
          "utf8",
        );
        return {
          title: data.title as string,
          date: data.date as string,
          kind: data.kind as string,
          body: await renderMdx(content),
          source,
        };
      }),
  );
  return (
    <div className={`${gameInter.variable} tp-app`}>
      <main className="tp-measure tp-craft">
        <header>
          <Link className="tp-back" href="/tebak-plat">
            ← Tebak Plat
          </Link>
          <p className="tp-eyebrow">Evan Yudistira · 2026</p>
          <h1>A little bit of craft.</h1>
          <p>
            Six components from a game about number plates.
            <br />
            Built to feel good. Made to be taken apart.
          </p>
        </header>
        <div className="tp-craft-grid">
          {entries.map((entry, i) => (
            <article key={entry.kind}>
              <div className="tp-craft-title">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h2>{entry.title}</h2>
                <time dateTime={entry.date}>{entry.date === "2026-10-14" ? "14 Oct 2026" : "13 Oct 2026"}</time>
              </div>
              <div className="tp-craft-story">{entry.body}</div>
              <CraftDemo kind={entry.kind} source={entry.source} />
            </article>
          ))}
        </div>
        <p className="tp-craft-install">
          Copy a component into a Next.js app with React and <code>motion</code>{" "}
          installed. The first five have no local imports. Plate copies a bundle
          with labelled files, layout data, glyph outlines, and the D-DIN licence.
        </p>
      </main>
    </div>
  );
}
