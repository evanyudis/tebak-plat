"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

export type ColorMode = "system" | "light" | "dark";

type ThemeContextType = {
  colorMode: ColorMode;
  applyColorMode: (mode: ColorMode) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorMode] = useState<ColorMode>("system");

  const applyColorMode = useCallback((mode: ColorMode) => {
    setColorMode(mode);
    localStorage.setItem("color-mode", mode);
    if (mode === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
      document.documentElement.classList.toggle("dark", prefersDark);
    } else {
      document.documentElement.setAttribute("data-theme", mode);
      document.documentElement.classList.toggle("dark", mode === "dark");
    }
  }, []);

  // Initialize from localStorage on mount (hydration-safe)
  useEffect(() => {
    const saved = localStorage.getItem("color-mode") as ColorMode | null;
    /* eslint-disable react-hooks/set-state-in-effect -- applyColorMode sets mode from localStorage */
    if (saved === "system" || saved === "light" || saved === "dark") {
      applyColorMode(saved);
    } else {
      applyColorMode("system");
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [applyColorMode]);

  // Listen for system preference changes when in "system" mode
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (colorMode === "system") {
        document.documentElement.setAttribute("data-theme", mediaQuery.matches ? "dark" : "light");
        document.documentElement.classList.toggle("dark", mediaQuery.matches);
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [colorMode]);

  // Listen for storage changes from other tabs/pages
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "color-mode" && e.newValue) {
        const newMode = e.newValue as ColorMode;
        if (newMode === "system" || newMode === "light" || newMode === "dark") {
          applyColorMode(newMode);
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [applyColorMode]);

  return (
    <ThemeContext.Provider value={{ colorMode, applyColorMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
