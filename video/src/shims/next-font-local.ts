import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Stand-in for next/font/local so the app's <Plate> renders unchanged.
// Each font file becomes one family and one class, loaded from public/fonts.
type Options = { src: string; weight?: string; display?: string; adjustFontFallback?: unknown };

export default function localFont({ src, weight }: Options) {
  const file = src.split("/").pop()!;
  const family = `tp-${file.replace(/\.woff2$/, "")}`;
  const className = family.replace(/[^a-zA-Z0-9_-]/g, "-");
  loadFont({ family, url: staticFile(`fonts/${file}`), weight: weight ?? "400" });
  if (typeof document !== "undefined" && !document.getElementById(className)) {
    const style = document.createElement("style");
    style.id = className;
    style.textContent = `.${className}{font-family:"${family}"}`;
    document.head.appendChild(style);
  }
  return { className, style: { fontFamily: family }, variable: className };
}
