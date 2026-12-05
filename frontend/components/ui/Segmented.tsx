/** One choice of a segmented control. */
export type SegmentedOption<T extends string | number> = {
  value: T;
  label: string;
};

type Props<T extends string | number> = {
  /** Radio group name (unique on the page). */
  name: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Pill-shaped radio buttons (e.g. "mi | km"). Put it inside a fieldset with a legend. */
export function Segmented<T extends string | number>(p: Props<T>) {
  return (
    <div className="segs">
      {p.options.map((o) => (
        <label key={o.value} className="seg">
          <input
            type="radio"
            name={p.name}
            value={o.value}
            checked={p.value === o.value}
            onChange={() => p.onChange(o.value)}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}
