/**
 * Small browser reads shared by the UI (call only in the browser, e.g. in
 * effects or event handlers).
 */

/** True when the user asked the system for less motion. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Reader for the current theme's CSS variables (design tokens), e.g. read("--ink"). */
export function cssVars(): (name: string) => string {
  const css = getComputedStyle(document.documentElement);
  return (name) => css.getPropertyValue(name).trim();
}

/** A saved browser choice, or null (nothing saved, or storage blocked). */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked: callers use their default
  }
}

/** Remember a browser choice (private mode / storage full: just not remembered). */
export function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // not remembered
  }
}
