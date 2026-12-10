import { HelpTip } from "@/components/ui/HelpTip";
import type { ReactNode } from "react";

/** One figure of the stats bar. */
export type Stat = {
  label: string;
  /** null = no value yet: shown as "–". */
  value: ReactNode | null;
  /** Unit, part of the value and always shown: "12.3 sq mi". */
  unit?: string;
  /** Small line under the value (e.g. the source); a "?" on short screens. */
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
    // The name goes on a group: a <dl> itself should not carry aria-label.
    <div role="group" aria-label={label}>
      <dl className="totals" data-n={items.length}>
        {items.map((s) => (
          <div key={s.label} data-stat={s.label}>
            <dt>
              {s.note ? (
                <LabelWithTip label={s.label} note={s.note} />
              ) : (
                s.label
              )}
            </dt>
            <dd className={s.text ? "txt" : undefined}>
              <span
                className="val"
                title={
                  typeof s.value === "string"
                    ? `${s.value}${s.unit ? ` ${s.unit}` : ""}`
                    : undefined
                }
              >
                {s.value ?? "–"}
                {s.value !== null && s.unit ? (
                  <small className="unit">{s.unit}</small>
                ) : null}
              </span>
              {s.note ? <small className="help-full">{s.note}</small> : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The label's last word and its "?" never part (no lone "?" line, GUI audit #24). */
function LabelWithTip({ label, note }: { label: string; note: ReactNode }) {
  const cut = label.lastIndexOf(" ") + 1;
  return (
    <>
      {label.slice(0, cut)}
      <span className="lbl-end">
        {label.slice(cut)}
        <HelpTip label={`About ${label.toLowerCase()}`}>{note}</HelpTip>
      </span>
    </>
  );
}
