import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const inter = "tp-Inter";
export const condensed = "tp-D-DINCondensed-Bold";

loadFont({ family: inter, url: staticFile("fonts/Inter-latin.woff2"), weight: "400 600" });
loadFont({ family: condensed, url: staticFile("fonts/D-DINCondensed-Bold.woff2"), weight: "700" });
