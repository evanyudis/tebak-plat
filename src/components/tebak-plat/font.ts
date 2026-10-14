import localFont from "next/font/local";

/** Google Fonts' Latin subset. Keep Japanese font faces out of the game stylesheet. */
export const receiptFont = localFont({
  src: "../../fonts/tebak-plat/DotGothic16-latin.woff2",
  weight: "400",
  display: "block",
  adjustFontFallback: false,
  fallback: ["Courier New", "monospace"],
});

/** Optional display keeps the first paint stable on slow mobile connections. */
export const gameInter = localFont({
  src: "../../fonts/tebak-plat/Inter-latin.woff2",
  weight: "400 600",
  variable: "--font-inter",
  display: "optional",
  adjustFontFallback: "Arial",
  fallback: ["Arial", "system-ui", "sans-serif"],
});
