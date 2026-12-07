"use client";

import { useEffect, useRef } from "react";

/** A changed search is counted once it has rested this long (sliders, typing). */
const SETTLE_MS = 1500;

/**
 * Calls `fire` (an analytics event) when `key` changes because of the user and
 * the result is ready. The first ready key (example on load, share link) is
 * not counted; quick changes in a row count once.
 */
export function useTrackChange(key: string, ready: boolean, fire: () => void) {
  const seen = useRef<string | null>(null);
  const latest = useRef(fire);
  useEffect(() => {
    latest.current = fire;
  });
  useEffect(() => {
    if (!ready) return;
    if (seen.current === null) {
      seen.current = key;
      return;
    }
    if (seen.current === key) return;
    const t = window.setTimeout(() => {
      seen.current = key;
      latest.current();
    }, SETTLE_MS);
    return () => window.clearTimeout(t);
  }, [key, ready]);
}
