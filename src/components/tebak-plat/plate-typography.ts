import { plateGlyphs } from "./plate-glyphs";

export function plateLettering(
  text: string,
  face: keyof typeof plateGlyphs,
  capHeight: number,
  maxWidth: number,
  tracking = 2.2,
) {
  const font = plateGlyphs[face];
  const scale = capHeight / font.capHeight;
  let cursor = 0;
  const paths = [...text.toUpperCase()].map((char) => {
    const glyph = font.glyphs[char as keyof typeof font.glyphs];
    if (!glyph) throw new Error(`Unsupported plate character: ${char}`);
    const run = { d: glyph.d, x: cursor };
    cursor += glyph.advance * scale + tracking;
    return run;
  });
  const width = Math.max(0, cursor - tracking);
  return { paths, scale, width, fit: Math.min(1, maxWidth / Math.max(width, 1)) };
}
