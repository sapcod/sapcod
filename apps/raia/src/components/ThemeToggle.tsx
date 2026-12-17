"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "yc_theme";
const THEME_EVENT = "yc-theme-change";

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

export function setAppTheme(next: "light" | "dark") {
  if (typeof document === "undefined") return;
  if (next === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota / private mode issues
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => setAppTheme(isDark ? "light" : "dark")}
      title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
      aria-label={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] text-[12px] font-bold text-[#0F172A] shadow-2xs transition hover:border-[#45C4D6] hover:bg-[#E6F7FA] ${
        compact ? "h-8 w-8 p-0" : "px-2.5 py-1.5"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 shrink-0 text-[#45C4D6]" />
      ) : (
        <Moon className="h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
      )}
      {!compact && <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
