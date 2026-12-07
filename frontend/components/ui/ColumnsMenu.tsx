"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePopoverPlace } from "@/components/ui/usePopoverPlace";
import { loadColumns, saveColumns } from "@/lib/ui/table-columns";

export type ColumnOption = { id: string; label: string };

/** No optional column shown (the bulk tables' default). */
const NONE: readonly string[] = [];

/**
 * Optional columns of a table: shown set (`defaults` until the browser's
 * saved choice is read after mount) and a toggle that saves it.
 */
export function useColumns(
  storageKey: string,
  options: readonly ColumnOption[],
  defaults: readonly string[] = NONE,
) {
  const [shown, setShown] = useState<readonly string[]>(defaults);
  useEffect(() => {
    const saved = loadColumns(
      storageKey,
      options.map((o) => o.id),
    );
    // Browser-only value: read after mount so the server HTML matches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setShown(saved);
  }, [storageKey, options]);
  const toggle = useCallback(
    (id: string, on: boolean) => {
      const next = options
        .map((o) => o.id)
        .filter((x) => (x === id ? on : shown.includes(x)));
      saveColumns(storageKey, next);
      setShown(next);
    },
    [storageKey, options, shown],
  );
  const has = useCallback((id: string) => shown.includes(id), [shown]);
  return { shown, toggle, has };
}

type Props = {
  options: readonly ColumnOption[];
  has: (id: string) => boolean;
  onToggle: (id: string, on: boolean) => void;
};

/**
 * Small "Columns" menu with a checkbox per optional column: a popover next to
 * its button (inside the screen and the tool box; closes on scroll, outside
 * click and Esc – the same placement as the "?" tips and the PNG options).
 */
export function ColumnsMenu({ options, has, onToggle }: Props) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLFieldSetElement>(null);
  usePopoverPlace(btn, pop);
  return (
    <div className="cols-menu">
      <button ref={btn} type="button" className="btn sm" popoverTarget={id}>
        <Icon name="table" size={15} />
        Columns
      </button>
      <fieldset ref={pop} id={id} popover="auto" className="cols-list">
        <legend className="sr-only">Show these columns</legend>
        {options.map((o) => (
          <label key={o.id}>
            <input
              type="checkbox"
              checked={has(o.id)}
              onChange={(e) => onToggle(o.id, e.target.checked)}
              data-col={o.id}
            />
            {o.label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
