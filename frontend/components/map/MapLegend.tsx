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
  /** Small heading, e.g. "Population (ACS estimate)". */
  title?: string;
  /** One short line under the items. */
  note?: string;
};

/** Always-visible map key over the map (top right), the same on both maps. */
export function MapLegend({ items, title, note }: Props) {
  return (
    <ul className="ov ov-tr key" aria-label="Map key">
      {title ? <li className="key-title">{title}</li> : null}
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
  );
}
