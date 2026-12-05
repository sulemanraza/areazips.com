type Props = {
  /** Field index of each center when there are several, else null. */
  colors: readonly number[] | null;
  ringLabels: readonly string[];
};

/** Always-visible map key: rings (one center) or centers (several), plus PO Box dots. */
export function MapLegend({ colors, ringLabels }: Props) {
  const items = colors
    ? colors.map((c) => ({ cls: `k${c}`, label: `Center ${c + 1}` }))
    : ringLabels.map((label, i) => ({
        cls: `r${i}`,
        label: `Ring ${i + 1} · ${label}`,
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
