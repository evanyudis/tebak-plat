import type { Metadata, Viewport } from "next";
import { ThemeScript } from "@/components/theme-script";
import { ThemeProvider } from "@/components/theme-provider";
import "./shell.css";
export const metadata: Metadata = {
  title: "Tebak Plat",
  description: "Permainan kecil di perjalanan.",
};
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
