"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { IconPalette } from "@tabler/icons-react";

const themes = [
  { id: "dark", label: "Midnight", color: "#00a884" },
  { id: "light", label: "Cloud", color: "#6366f1" },
  { id: "ocean", label: "Ocean", color: "#0ea5e9" },
  { id: "forest", label: "Forest", color: "#22a06b" },
  { id: "sunset", label: "Sunset", color: "#e8795b" },
];

const ThemeContext = createContext({
  theme: "dark",
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const saved =
      localStorage.getItem("chatzio-theme") ||
      localStorage.getItem("nivora-theme");
    const initial = themes.some((option) => option.id === saved)
      ? saved
      : window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  const selectTheme = (next) => {
    setTheme(next);
    localStorage.setItem("chatzio-theme", next);
    document.documentElement.dataset.theme = next;
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme: selectTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

export function ThemeToggle({ className = "", placement = "below" }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Choose color theme"
        aria-expanded={open}
        title={`Theme: ${themes.find((option) => option.id === theme)?.label || theme}`}
        className={`size-10 cursor-pointer rounded-full flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)] transition ${className}`}
      >
        <IconPalette size={19} />
      </button>
      {open && (
        <div
          className={`absolute z-[100] w-48 rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-2 shadow-2xl ${placement === "right" ? "bottom-0 left-full ml-3" : "top-full right-0 mt-2"}`}
        >
          <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Choose theme
          </p>
          {themes.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setTheme(option.id);
                setOpen(false);
              }}
              className={`w-full rounded-lg px-2 py-2 text-sm text-[var(--text)] flex items-center gap-3 hover:bg-[var(--surface-hover)] ${theme === option.id ? "bg-[var(--surface)]" : ""}`}
            >
              <span
                className="size-4 rounded-full ring-2 ring-white/10"
                style={{ backgroundColor: option.color }}
              />
              <span className="flex-1 text-left">{option.label}</span>
              {theme === option.id && (
                <span className="text-xs text-[var(--accent)]">Active</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
