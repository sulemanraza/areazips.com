"use client";

import type { KeyboardEvent, ReactNode } from "react";

export type TabItem<T extends string> = { id: T; label: ReactNode };

type Props<T extends string> = {
  items: readonly TabItem<T>[];
  selected: T;
  onSelect: (id: T) => void;
  /** Prefix for tab / panel ids: tab = `${idPrefix}-tab-${id}`, panel = `${idPrefix}-panel-${id}`. */
  idPrefix: string;
  label: string;
  className: string;
};

/** Accessible tab list (arrow keys, Home/End). Panels use `tabPanelProps`. */
export function Tabs<T extends string>({
  items,
  selected,
  onSelect,
  idPrefix,
  label,
  className,
}: Props<T>) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = items.findIndex((it) => it.id === selected);
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % items.length
        : e.key === "ArrowLeft"
          ? (i - 1 + items.length) % items.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? items.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    onSelect(items[next].id);
    document.getElementById(`${idPrefix}-tab-${items[next].id}`)?.focus();
  };
  return (
    <div
      className={className}
      role="tablist"
      aria-label={label}
      onKeyDown={onKey}
    >
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${it.id}`}
          aria-selected={it.id === selected}
          aria-controls={`${idPrefix}-panel-${it.id}`}
          tabIndex={it.id === selected ? 0 : -1}
          onClick={() => onSelect(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Props for the panel that belongs to tab `id`. */
export function tabPanelProps(idPrefix: string, id: string) {
  return {
    role: "tabpanel" as const,
    id: `${idPrefix}-panel-${id}`,
    "aria-labelledby": `${idPrefix}-tab-${id}`,
  };
}
