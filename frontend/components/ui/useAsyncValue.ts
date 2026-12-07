"use client";

import { useEffect, useRef, useState } from "react";
import { IDLE_FALLBACK_MS, IDLE_TIMEOUT_MS } from "@/lib/site";

/** Wait for an idle moment so heavy work never blocks typing or scrolling. */
export function whenIdle(fn: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: IDLE_TIMEOUT_MS });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, IDLE_FALLBACK_MS);
  return () => window.clearTimeout(id);
}

type Slot<T> = { key: string; value: T | null; failed: boolean };

export type AsyncValue<T> = {
  /** The value for the current key, or null while it loads (or after it failed). */
  value: T | null;
  /** The load for the current key failed. */
  failed: boolean;
};

type Options = {
  /** Start the load in idle time (for things only needed to draw). */
  idle?: boolean;
  /**
   * After a failure, the load runs again when this changes (any new user
   * input), so one network blip never leaves the tool stuck on an error.
   */
  retryToken?: string;
};

/**
 * Result of `load()` for `key`. A value always belongs to the key it was loaded
 * for, so after the key changes the old value is never shown as current.
 * `key` = null means nothing to load. `load` must only read what `key` describes.
 */
export function useAsyncValue<T>(
  key: string | null,
  load: () => Promise<T>,
  { idle = false, retryToken = "" }: Options = {},
): AsyncValue<T> {
  const [slot, setSlot] = useState<Slot<T> | null>(null);
  const current = key !== null && slot?.key === key ? slot : null;
  const retry = current?.failed ? retryToken : "";

  // Latest load function and slot, read only inside the effect below.
  const loadRef = useRef(load);
  const slotRef = useRef(slot);
  useEffect(() => {
    loadRef.current = load;
    slotRef.current = slot;
  });

  useEffect(() => {
    if (key === null) return;
    const have = slotRef.current;
    if (have?.key === key && !have.failed) return; // already loaded
    let live = true;
    const run = () =>
      loadRef.current().then(
        (value) => live && setSlot({ key, value, failed: false }),
        () => live && setSlot({ key, value: null, failed: true }),
      );
    const cancel = idle ? whenIdle(run) : (run(), () => {});
    return () => {
      live = false;
      cancel();
    };
  }, [key, idle, retry]);

  return { value: current?.value ?? null, failed: current?.failed ?? false };
}
