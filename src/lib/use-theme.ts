"use client";

import { useCallback, useEffect, useState } from "react";
import { readStore, writeStore } from "@/lib/storage";

export type Theme = "light" | "dark";
/** 用户偏好：浅色 / 深色 / 跟随系统。 */
export type ThemePreference = Theme | "system";

const KEY = "theme";
const QUERY = "(prefers-color-scheme: light)";

function systemTheme(): Theme {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia(QUERY).matches ? "light" : "dark";
}

function resolvePreference(): ThemePreference {
  const stored = readStore<ThemePreference | null>(KEY, null);
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "system";
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(resolvePreference);
  const [theme, setTheme] = useState<Theme>(() =>
    resolvePreference() === "system" ? systemTheme() : (resolvePreference() as Theme),
  );

  // 跟随系统时监听系统主题变化。
  useEffect(() => {
    if (preference !== "system") {
      setTheme(preference);
      return;
    }
    const media = window.matchMedia(QUERY);
    const sync = () => setTheme(media.matches ? "light" : "dark");
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [preference]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    writeStore(KEY, preference);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0b0b0f" : "#f8f8fb");
  }, [theme, preference]);

  /** 依次切换：跟随系统 → 浅色 → 深色 → 跟随系统。 */
  const toggle = useCallback(
    () =>
      setPreference((current) =>
        current === "system" ? "light" : current === "light" ? "dark" : "system",
      ),
    [],
  );

  return { theme, preference, setPreference, toggle };
}
