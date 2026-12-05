"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

/**
 * Full screen for one element (Fullscreen API). `supported` is false on the
 * server and in browsers without the API (e.g. iPhone Safari), so the button
 * can be hidden there. Esc leaves full screen (browser default).
 */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    // Read after mount: the server cannot know, and the first render must match it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(Boolean(document.fullscreenEnabled));
    const sync = () => setOn(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [ref]);

  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen().catch(() => {});
  }, [ref]);

  return { supported, on, toggle };
}

/**
 * Run `done` once the element has changed size and then stopped (panel
 * animation, full screen), checked every frame. If the size never changes
 * (no animation, reduced motion, nothing to do) it runs after `maxMs`.
 */
export function whenSizeSettles(
  el: HTMLElement,
  done: () => void,
  maxMs = 400,
) {
  const t0 = performance.now();
  const sizeOf = () => {
    const r = el.getBoundingClientRect();
    return `${r.width}x${r.height}`;
  };
  const first = sizeOf();
  let last = first;
  let same = 0;
  let id = 0;
  const tick = () => {
    const size = sizeOf();
    same = size === last ? same + 1 : 0;
    last = size;
    const changedAndStill = size !== first && same >= 3;
    if (changedAndStill || performance.now() - t0 > maxMs) done();
    else id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
