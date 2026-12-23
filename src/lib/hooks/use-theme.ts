"use client";

import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark" | "high-contrast";

const THEME_STORAGE_KEY = "hiresettle_theme";

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "high-contrast";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(storedTheme)) {
      document.documentElement.dataset.theme = storedTheme;
      setTheme(storedTheme);
    }
  }, []);

  const updateTheme = useCallback((nextTheme: Theme) => {
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setTheme(nextTheme);
  }, []);

  return { theme, setTheme: updateTheme };
}
