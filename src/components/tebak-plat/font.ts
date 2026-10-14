import localFont from "next/font/local";

/** Optional display keeps the first paint stable on slow mobile connections. */
export const gameInter = localFont({
  src: "../../fonts/tebak-plat/Inter-latin.woff2",
  weight: "400 600",
  variable: "--font-inter",
  display: "optional",
  adjustFontFallback: "Arial",
  fallback: ["Arial", "system-ui", "sans-serif"],
});
