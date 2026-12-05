import type { RingInfo } from "@/components/radius/useZipSearch";

type Props = {
  /** Field index of each center when there are several, else null. */
  colors: readonly number[] | null;
  rings: readonly RingInfo[];
};

/** Always-visible map key: rings (one center) or centers (several), plus PO Box squares. */
export function MapLegend({ colors, rings }: Props) {
  const items = colors
    ? colors.map((c) => ({ cls: `k${c}`, label: `Center ${c + 1}` }))
    : rings.map((ring, i) => ({
        cls: `r${i}`,
        label: `Ring ${i + 1} · ${ring.label}`,
      }));
  return (
    <ul className="ov ov-tr key" aria-label="Map key">
      {items.map((it) => (
        <li key={it.cls}>
          <i className={`key-dot ${it.cls}`} aria-hidden="true" />
          {it.label}
        </li>
      ))}
      <li>
        <i className="key-dot po" aria-hidden="true" />
        PO Box / unique
      </li>
    </ul>
  );
}
