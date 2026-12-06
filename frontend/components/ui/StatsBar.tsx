import type { ReactNode } from "react";

/** One figure of the stats bar. */
export type Stat = {
  label: string;
  /** null = no value yet: shown as "–". */
  value: ReactNode | null;
  /** Small line under the value (e.g. the source). */
  note?: ReactNode;
  /** Words, not a number: smaller sans-serif text that may wrap. */
  text?: boolean;
};

/**
 * The bar of key figures above the map, the same on every tool (radius: the
 * search totals; ZIP map, distance, county: the current result).
 */
export function StatsBar({ items, label }: { items: Stat[]; label: string }) {
  return (
    <dl className="totals" data-n={items.length} aria-label={label}>
      {items.map((s) => (
        <div key={s.label} data-stat={s.label}>
          <dt>{s.label}</dt>
          <dd className={s.text ? "txt" : undefined}>
            <span
              className="val"
              title={typeof s.value === "string" ? s.value : undefined}
            >
              {s.value ?? "–"}
            </span>
            {s.note ? <small>{s.note}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
