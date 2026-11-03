/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import path from "node:path";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// The video renders the app's own <Plate> from ../src. Point its Next-only
// font loader at a Remotion shim, and keep one copy of React for both trees.
const local = (name: string) => path.resolve(process.cwd(), "node_modules", name);
Config.overrideBundlerConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...(config.resolve?.alias ?? {}),
      "next/font/local": path.resolve(process.cwd(), "src/shims/next-font-local.ts"),
      react: local("react"),
      "react-dom": local("react-dom"),
      "motion/react": path.join(local("motion"), "dist/es/react.mjs"),
      "@tebak-plat": path.resolve(process.cwd(), "../src/components/tebak-plat"),
    },
  },
}));
