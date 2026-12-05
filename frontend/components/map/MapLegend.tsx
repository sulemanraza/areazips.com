"use client";

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { MAP_KEY_STORAGE_KEY } from "@/lib/site";

/** One row of the map key. */
export type LegendItem = {
  label: string;
  /** Paint or color class (e.g. "r0", "qnt2", "po"). */
  cls: string;
  /** dot = ring / center color, square = PO Box marker, swatch = area fill. */
  shape: "dot" | "square" | "swatch";
};

type Props = {
  items: readonly LegendItem[];
  /** Small heading, e.g. "Population (ACS est.)". */
  title?: string;
  /** One short line under the items. */
  note?: string;
};

function readOpen(): boolean {
  try {
    return localStorage.getItem(MAP_KEY_STORAGE_KEY) !== "closed";
  } catch {
    return true; // storage blocked: open
  }
}

function saveOpen(open: boolean) {
  try {
    localStorage.setItem(MAP_KEY_STORAGE_KEY, open ? "open" : "closed");
  } catch {
    // Private mode: the choice is just not remembered.
  }
}

/**
 * Map key over the map (top right), the same on both maps and every tool.
 * A small toggle folds it away so it never has to cover the map; the choice
 * is remembered in this browser.
 */
export function MapLegend({ items, title, note }: Props) {
  const [open, setOpen] = useState(true);
  const id = useId();
  useEffect(() => {
    // Browser-only value: read after mount so the server HTML (open) matches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(readOpen());
  }, []);
  const toggle = () => {
    saveOpen(!open);
    setOpen(!open);
  };
  return (
    <div className="ov ov-tr key-box" data-open={open ? "true" : "false"}>
      <button
        type="button"
        className="key-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
      >
        <Icon name="info" size={14} />
        {title ?? "Map key"}
        <Icon name={open ? "chevron-up" : "chevron-down"} size={14} />
      </button>
      <ul id={id} className="key" aria-label="Map key" hidden={!open}>
        {items.map((it) => (
          <li key={`${it.cls}|${it.label}`}>
            <i
              className={
                it.shape === "swatch"
                  ? `key-swatch ${it.cls}`
                  : `key-dot ${it.shape === "square" ? "po" : it.cls}`
              }
              aria-hidden="true"
            />
            {it.label}
          </li>
        ))}
        {note ? <li className="key-note">{note}</li> : null}
      </ul>
    </div>
  );
}
