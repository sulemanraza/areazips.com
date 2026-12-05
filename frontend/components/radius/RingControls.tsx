"use client";

import { useState, type Dispatch } from "react";
import { Segmented } from "@/components/ui/Segmented";
import type { Unit } from "@/lib/search/geo";
import {
  MAX_RINGS,
  RADIUS_MAX,
  RADIUS_MIN,
  RADIUS_SLIDER_MAX,
  RADIUS_STEP,
} from "@/lib/site";
import { ringRanks, type ToolAction } from "@/lib/search/tool-state";

type Props = {
  rings: readonly number[];
  unit: Unit;
  /** Several centers: rings are not color-coded (colors show the center). */
  multi: boolean;
  dispatch: Dispatch<ToolAction>;
};

const COUNT_OPTIONS = Array.from({ length: MAX_RINGS }, (_, i) => ({
  value: i + 1,
  label: `${i + 1} ring${i ? "s" : ""}`,
}));

/** 1–3 rings, each with a slider and a number box kept in sync; sorted when a value is committed. */
export function RingControls({ rings, unit, multi, dispatch }: Props) {
  const sliderMax = RADIUS_SLIDER_MAX[unit];
  const set = (index: number, raw: string) => {
    const value = Number(raw);
    if (raw !== "" && Number.isFinite(value) && value > 0)
      dispatch({ type: "setRing", index, value });
  };
  const sort = () => dispatch({ type: "sortRings" });
  // Color by size, like the map, even before the rings are re-sorted.
  const ranks = ringRanks(rings);
  return (
    <fieldset className="fs">
      <legend className="cap">Rings</legend>
      <Segmented
        name="ring-count"
        options={COUNT_OPTIONS}
        value={rings.length}
        onChange={(count) => dispatch({ type: "setRingCount", count })}
      />
      {rings.map((r, i) => (
        <div className="ring-row" key={i}>
          <span
            className={multi ? "cdot muted-dot" : `cdot r${ranks[i]}`}
            aria-hidden="true"
          />
          <input
            type="range"
            min={RADIUS_MIN}
            max={sliderMax}
            step={RADIUS_STEP}
            value={Math.min(r, sliderMax)}
            aria-label={`Ring ${i + 1} radius slider`}
            onChange={(e) => set(i, e.target.value)}
            onPointerUp={sort}
            onKeyUp={sort}
          />
          <RadiusBox
            value={r}
            label={`Ring ${i + 1} radius in ${unit === "mi" ? "miles" : "kilometers"}`}
            onValue={(raw) => set(i, raw)}
            onDone={sort}
          />
          <span className="u">{unit}</span>
        </div>
      ))}
    </fieldset>
  );
}

type BoxProps = {
  value: number;
  label: string;
  onValue: (raw: string) => void;
  onDone: () => void;
};

/** Number box that keeps what is being typed ("7.", "") until it is a valid radius. */
function RadiusBox({ value, label, onValue, onDone }: BoxProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="input"
      type="number"
      inputMode="decimal"
      min={RADIUS_MIN}
      max={RADIUS_MAX}
      step={RADIUS_STEP}
      value={draft ?? String(value)}
      aria-label={label}
      onChange={(e) => {
        setDraft(e.target.value);
        onValue(e.target.value);
      }}
      onBlur={() => {
        setDraft(null);
        onDone();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          setDraft(null);
          onDone();
        }
      }}
    />
  );
}
