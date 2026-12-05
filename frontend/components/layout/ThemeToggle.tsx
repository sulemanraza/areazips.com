"use client";

import { Icon } from "@/components/ui/Icon";
import { THEME_STORAGE_KEY } from "@/lib/site";

/**
 * Switches light/dark. The current theme lives on <html data-theme>, set before
 * paint by public/js/theme-init.js, so this button keeps no React state and both
 * icons are rendered (CSS shows the right one) – no hydration mismatch.
 */
export function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked (private mode); the switch still works for this page.
    }
  }

  return (
    <button
      className="icon-btn"
      type="button"
      onClick={toggleTheme}
      aria-label="Switch dark or light theme"
    >
      <Icon name="moon" className="theme-light-ico" />
      <Icon name="sun" className="theme-dark-ico" />
    </button>
  );
}
