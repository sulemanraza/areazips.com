"use client";

import { useCallback, useEffect, useState } from "react";
import { PANEL_COLLAPSE_MIN_PX } from "@/lib/site";

export type PanelSide = "left" | "right";
export type PanelsOpen = Record<PanelSide, boolean>;

const ALL_OPEN: PanelsOpen = { left: true, right: true };
const storageKey = (id: string) => `az-panels-${id}`;

function readSaved(id: string): PanelsOpen {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(id)) ?? "null");
    return {
      left: raw?.left !== false,
      right: raw?.right !== false,
    };
  } catch {
    return ALL_OPEN; // storage blocked or broken value: default, both open
  }
}

function save(id: string, open: PanelsOpen) {
  try {
    localStorage.setItem(storageKey(id), JSON.stringify(open));
  } catch {
    // Private mode / storage full: the choice just is not remembered.
  }
}

/**
 * Open / closed state of the side panels, remembered per layout id in
 * localStorage. Panels only collapse on wide screens (≥ PANEL_COLLAPSE_MIN_PX);
 * on phones `open` is always both true, so nothing is ever hidden there.
 */
export function usePanels(id: string) {
  const [saved, setSaved] = useState<PanelsOpen>(ALL_OPEN);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${PANEL_COLLAPSE_MIN_PX}px)`);
    // Browser-only values: read after mount so the server HTML (both open) matches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(readSaved(id));
    setWide(mq.matches);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [id]);

  const toggle = useCallback(
    (side: PanelSide) =>
      setSaved((s) => {
        const next = { ...s, [side]: !s[side] };
        save(id, next);
        return next;
      }),
    [id],
  );

  const show = useCallback(
    (side: PanelSide) =>
      setSaved((s) => {
        if (s[side]) return s;
        const next = { ...s, [side]: true };
        save(id, next);
        return next;
      }),
    [id],
  );

  const open = wide ? saved : ALL_OPEN;
  return { open, toggle, show };
}
